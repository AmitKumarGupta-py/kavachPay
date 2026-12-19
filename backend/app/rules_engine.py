"""Deterministic Python fraud rules engine, URL/UPI parser, GSTIN checksum & invoice auditor."""

from decimal import Decimal, InvalidOperation
import html
import ipaddress
import re
from typing import Iterable
from urllib.parse import parse_qs, urlparse

from app.schemas import (
    ExtractedEvidence,
    InvoiceAuditResult,
    InvoiceExtractedData,
    RuleIndicator,
)

OFFICIAL_INDIAN_DOMAINS: frozenset[str] = frozenset(
    {
        "bank.in",
        "sbi.co.in",
        "onlinesbi.sbi",
        "hdfcbank.com",
        "icicibank.com",
        "axisbank.com",
        "kotak.com",
        "kotak811.com",
        "pnbindia.in",
        "bankofbaroda.in",
        "bankofindia.co.in",
        "indianbank.in",
        "canarabank.com",
        "unionbankofindia.co.in",
        "idfcfirstbank.com",
        "indusind.com",
        "yesbank.in",
        "federalbank.co.in",
        "paytm.com",
        "phonepe.com",
        "pay.google.com",
        "bhimupi.org.in",
        "razorpay.com",
        "bharatpe.com",
        "npci.org.in",
        "upi.npci.org.in",
        "rbi.org.in",
        "irctc.co.in",
        "gov.in",
        "nic.in",
        "uidai.gov.in",
        "epfindia.gov.in",
        "incometax.gov.in",
        "indiapost.gov.in",
        "cybercrime.gov.in",
        "sancharsaathi.gov.in",
    }
)

# Core brand domain stems used strictly for ASCII lookalike/typosquat detection
_TYPOSQUAT_STEMS: tuple[str, ...] = (
    "onlinesbi",
    "hdfcbank",
    "icicibank",
    "axisbank",
    "kotak",
    "pnbindia",
    "bankofbaroda",
    "canarabank",
    "idfcfirstbank",
    "indusind",
    "paytm",
    "phonepe",
    "bharatpe",
    "razorpay",
    "npci",
    "bhimupi",
    "cybercrime",
    "sancharsaathi",
    "indiapost",
    "incometax",
    "epfindia",
)
# Exact homoglyph/confusable replacements for short 3-4 letter brands (avoids edit-distance noise)
_SHORT_BRAND_CONFUSABLES: frozenset[str] = frozenset(
    {"sb1", "5bi", "sbl", "y0n0", "y0no", "yon0", "rb1", "rbl-rbi", "up1", "pnb1"}
)

SUSPICIOUS_TLDS: tuple[str, ...] = (
    ".xyz",
    ".top",
    ".click",
    ".tk",
    ".ml",
    ".ga",
    ".cf",
    ".gq",
    ".shop",
    ".zip",
    ".mov",
    ".cfd",
    ".sbs",
    ".buzz",
    ".icu",
    ".live",
    ".online",
    ".site",
    ".loan",
    ".vip",
    ".info",
    ".club",
)
URL_SHORTENERS: frozenset[str] = frozenset(
    {
        "bit.ly",
        "tinyurl.com",
        "cutt.ly",
        "t.co",
        "rb.gy",
        "is.gd",
        "shorturl.at",
        "goo.gl",
        "ow.ly",
        "lnkd.in",
        "buff.ly",
        "rebrand.ly",
        "tiny.cc",
        "bit.do",
        "s.id",
        "wa.me",
        "t.me",
        "forms.gle",
    }
)
TARGETED_BRAND_KEYWORDS: frozenset[str] = frozenset(
    {
        "sbi",
        "yono",
        "hdfc",
        "icici",
        "axis",
        "kotak",
        "pnb",
        "bob",
        "canara",
        "npci",
        "rbi",
        "upi",
        "paytm",
        "phonepe",
        "gpay",
        "aadhaar",
        "pan",
        "epfo",
        "trai",
        "uidai",
        "fastag",
        "challan",
        "indiapost",
    }
)
# Longer brand tokens safe to detect inside concatenated words like 'onlinesbi-kyc' or 'paytmrefund'
_COMPOUND_BRAND_SUBSTRINGS: tuple[str, ...] = (
    "onlinesbi",
    "yono",
    "hdfc",
    "icici",
    "kotak",
    "npci",
    "paytm",
    "phonepe",
    "aadhaar",
    "epfo",
    "trai",
    "uidai",
    "fastag",
    "challan",
    "indiapost",
)

GSTIN_REGEX = re.compile(r"^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][1-9A-Z]Z[0-9A-Z]$")
_GSTIN_CHARSET = "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ"
_VALID_GST_SLABS: frozenset[Decimal] = frozenset(
    {
        Decimal("0"),
        Decimal("0.25"),
        Decimal("3"),
        Decimal("5"),
        Decimal("12"),
        Decimal("18"),
        Decimal("28"),
    }
)

_PIN_TO_RECEIVE_REGEX = re.compile(
    r"(?i)(?:"
    r"enter\s+(?:your\s+)?(?:upi\s*)?pin\s+(?:to|for)\s+(?:receive|get|accept|claim|credit)"
    r"|upi\s*pin\s+(?:to|for)\s+(?:refund|receive|cashback|prize)"
    r"|scan\s+(?:this\s+)?qr\s*(?:code)?\s+(?:to|and)\s+(?:enter\s+(?:your\s+)?(?:upi\s*)?pin\s+to\s+)?(?:receive|get|accept|claim|refund)"
    r"|accept\s+(?:the\s+)?collect\s+request\s+to\s+(?:get|receive)"
    r"|pay\s*(?:rs\.?|inr|₹)?\s*(?:1|2|5|10)\s+(?:to|for)\s+(?:verify|verification|unlock|activate|receive)"
    r"|(?:upi\s*)?pin\s+dalo\s+(?:paise|paisa|amount|refund)\s+(?:mil|aa|credit)"
    r"|pais[ae]\s+(?:lene|receive|paane)\s+ke\s+liye\s+(?:upi\s*)?pin"
    r"|qr\s*(?:code)?\s*scan\s*karo\s+(?:pais[ae]|amount|refund)\s+(?:ke\s+liye|mil)"
    r"|(?:पैसे|रुपये|रिफंड)\s+(?:लेने|पाने|मिलने|मिळवण्यासाठी).{0,25}(?:यूपीआई\s*पिन|UPI\s*PIN|पिन|QR)"
    r"|(?:यूपीआई\s*पिन|पिन)\s+(?:डालो|डालें|टाका).{0,20}(?:पैसे|रिफंड|मिल)"
    # Tamil
    r"|பணம்\s+பெற.{0,25}(?:UPI\s*PIN|பின்|QR)"
    # Telugu
    r"|డబ్బు\s+(?:పొందడానికి|అందుకోవడానికి).{0,25}(?:UPI\s*PIN|పిన్|QR)"
    # Bengali
    r"|টাকা\s+(?:পেতে|পাওয়ার\s+জন্য).{0,25}(?:UPI\s*PIN|পিন|QR)"
    r")"
)

_CREDENTIAL_WARNING_REGEX = re.compile(
    r"(?i)\b(?:"
    r"(?:never|do\s+not|don't)\s+(?:share|disclose|give|tell)\s+(?:your\s+|any\s+)?(?:otp|pin|cvv|mpin|password)(?:\s*(?:,|/|or|and)\s*(?:otp|pin|cvv|mpin|password))*"
    r"|banks?\s+never\s+asks?\s+(?:for\s+)?(?:your\s+)?(?:otp|pin|cvv|mpin|password)(?:\s*(?:,|/|or|and)\s*(?:otp|pin|cvv|mpin|password))*"
    r"|(?:sbi|hdfc|icici|axis|kotak|rbi|npci)\s+never\s+asks?\s+(?:for\s+)?(?:your\s+)?(?:otp|pin|cvv|mpin|password)(?:\s*(?:,|/|or|and)\s*(?:otp|pin|cvv|mpin|password))*"
    r")"
)

_CREDENTIAL_REQUEST_REGEX = re.compile(
    r"(?i)(?:"
    r"(?:enter|share|send|provide|submit|tell|type|confirm|verify|forward)\s+(?:your\s+|the\s+|me\s+the\s+)?(?:otp|cvv|atm\s*pin|mpin|upi\s*pin|net\s*banking\s*password|password|6[\s-]*digit\s+(?:otp|verification\s+code|code)|verification\s+code)"
    r"|send\s+(?:a\s+)?screenshot\s+of\s+(?:the\s+)?otp"
    r"|forward\s+(?:the\s+)?sms"
    r"|(?:otp|cvv|atm\s*pin|mpin|netbanking\s*password)\s+(?:is\s+required|to\s+complete|for\s+verification)"
    r"|(?:otp|cvv|upi\s*pin|mpin|password)\s+(?:batao|bhejo|do|dalo|share\s*karo)"
    r"|(?:ओटीपी|OTP|सीवीवी|पिन|पासवर्ड)\s+(?:बताओ|बताएं|भेजो|भेजें|साझा\s*करें|सांगा|द्या|टाका)"
    # Tamil
    r"|(?:OTP|ஓடிபி|பின்|கடவுச்சொல்)\s*(?:சொல்லுங்கள்|அனுப்பவும்|பகிரவும்)"
    # Telugu
    r"|(?:OTP|ఓటీపీ|పిన్|పాస్‌వర్డ్)\s*(?:చెప్పండి|పంపండి|పంచుకోండి)"
    # Bengali
    r"|(?:OTP|ওটিপি|পিন|পাসওয়ার্ড)\s*(?:বলুন|পাঠান|দিন|শেয়ার\s*করুন)"
    r")"
)

_REMOTE_ACCESS_REGEX = re.compile(
    r"(?i)\b(anydesk|teamviewer|quicksupport|rustdesk|screen\s*share|share\s+(?:your\s+)?screen)\b"
)

_VISHING_COERCION_REGEX = re.compile(
    r"(?i)(?:"
    r"digital\s+arrest"
    r"|(?:do\s+not|don't)\s+(?:disconnect|hang\s*up|cut\s+the\s+call|tell\s+(?:anyone|your\s+family))"
    r"|stay\s+on\s+(?:the\s+|this\s+)?(?:call|line|video\s*call|skype|whatsapp\s*call)"
    r"|(?:call|phone)\s+mat\s+kaat(?:na|o)|kisi\s+ko\s+mat\s+bata(?:na|o)"
    r"|(?:transfer|move|deposit|send)\s+(?:your\s+)?(?:money|funds?|balance|amount)\s+(?:to|into)\s+(?:a\s+|an\s+|the\s+)?(?:safe|verification|rbi|reserve\s+bank|court|police|secret)\s*account"
    r"|(?:press|dial)\s+[0-9]\s+(?:now\s+)?(?:to\s+)?(?:speak|talk|connect|avoid|stop).{0,40}(?:officer|trai|block|disconnect|police|customs|customer\s*care)"
    r"|(?:cbi|ed|ncb|mumbai\s+police|cyber\s+police|narcotics|customs)\s+(?:officer|department|headquarters|warrant|investigation|arrest|video\s*call)"
    r"|aadhaar\s+(?:number\s+)?(?:is\s+)?(?:linked|used|involved)\s+(?:in|with)\s+(?:money\s+laundering|drugs|narcotics|illegal\s+parcel|fraud)"
    r"|read\s+(?:out\s+)?(?:the\s+)?(?:otp|6[\s-]*digit\s+(?:code|otp))"
    r"|डिजिटल\s*अरेस्ट"
    r"|(?:फोन|कॉल)\s+मत\s+काट(?:ना|ो|ें)|किसी\s+को\s+मत\s+बता(?:ना|ओ|एं)"
    r"|(?:कॉल|फोन)\s+कट\s+करू\s+नका|कोणालाही\s+सांगू\s+नका"
    r"|(?:सेफ|सुरक्षित|वेरिफिकेशन|आरबीआई|RBI)\s*(?:अकाउंट|खाते|खात्यात).{0,20}(?:पैसे|राशि|रक्कम|ट्रांसफर|भेज|पाठव)"
    # Tamil
    r"|டிஜிட்டல்\s*அரெஸ்ட்|அழைப்பைத்?\s*துண்டிக்க\s*வேண்டாம்|யாருக்கும்\s*சொல்ல\s*வேண்டாம்"
    # Telugu
    r"|డిజిటల్\s*అరెస్ట్|కాల్\s*కట్\s*చేయవద్దు|ఎవరికీ\s*చెప్పవద్దు"
    # Bengali
    r"|ডিজিটাল\s*অ্যারেস্ট|কল\s*কাটবেন\s*না|কাউকে\s*বলবেন\s*না"
    r")"
)

_INVESTMENT_TASK_SCAM_REGEX = re.compile(
    r"(?i)(?:"
    r"(?:guaranteed|assured|risk[\s-]*free)\s+(?:daily\s+|weekly\s+|monthly\s+)?(?:return|returns|profit|income)"
    r"|(?:double|triple)\s+your\s+(?:money|investment)"
    r"|(?:vip|exclusive)\s+(?:trading|stock|ipo|crypto)\s+(?:group|signal|app)"
    r"|prepaid\s+task|telegram\s+task|like\s+and\s+subscribe\s+(?:to\s+)?earn|work\s+from\s+home.{0,25}per\s+day"
    r"|pay\s+(?:security\s+)?deposit\s+(?:to\s+)?(?:withdraw|unlock)\s+(?:your\s+)?(?:profit|earnings|commission|winnings)"
    r")"
)

_URGENCY_REGEX = re.compile(
    r"(?i)(?:"
    r"account\s+(?:will\s+be\s+|has\s+been\s+)?(?:blocked|frozen|suspended|deactivated)"
    r"|khata\s+(?:band|block|freeze)"
    r"|kyc\s+(?:expires?|expired|pending|suspended)"
    r"|digital\s+arrest"
    r"|police\s+case|cbi\s+(?:case|officer|warrant|call)"
    r"|customs\s+(?:seized|clearance|parcel)|fedex\s+(?:parcel|narcotics|drugs)"
    r"|trai\s+(?:notice|disconnect)|sim\s+(?:will\s+be\s+)?(?:blocked|deactivated)"
    r"|electricity\s+(?:will\s+be\s+)?disconnected|bijli\s+kat"
    r"|fastag\s+(?:blacklisted|blocked|suspended)|traffic\s+challan"
    r"|part[\s-]*time\s+job|telegram\s+task|prepaid\s+task"
    r"|expires?\s+in\s+\d+\s+(?:hour|hours|min|minutes)"
    r"|urgent\s*:|immediately\s+or\s+"
    r"|खाता\s+(?:बंद|ब्लॉक|फ्रीज़)|खाते\s+बंद|सिम\s+ब्लॉक|केवाईसी\s+(?:समाप्त|अधूरी|अपडेट)|बिजली\s+काट"
    # Tamil
    r"|கணக்கு\s+(?:முடக்கப்படும்|நிறுத்தப்படும்)|KYC\s+காலாவதி"
    # Telugu
    r"|ఖాతా\s+(?:బ్లాక్|నిలిపివేయబడుతుంది)|KYC\s+గడువు"
    # Bengali
    r"|অ্যাকাউন্ট\s+(?:বন্ধ|ব্লক)|KYC\s+(?:বাতিল|মেয়াদ)"
    r")"
)

_APK_LINK_REGEX = re.compile(r"(?i)\b(?:https?://[^\s<>\"'\]\)]+\.apk(?:\?[^\s<>\"'\]\)]*)?|[a-z0-9._-]+\.apk\b)")
_UPI_DEEP_LINK_REGEX = re.compile(r"(?i)\bupi://(?:pay|collect|mandate)\?[^\s<>\"'\]\)]+")
_UPI_ID_REGEX = re.compile(r"\b[a-zA-Z0-9._-]{2,64}@[a-zA-Z0-9]{2,32}\b")
_PHONE_EXTRACT_REGEX = re.compile(r"(?<!\d)(?:\+?91[\s-]?)?[6-9]\d{4}[\s-]?\d{5}(?!\d)")

_URL_EXTRACT_REGEX = re.compile(
    r"(?i)\b(?:https?://|www\.)[^\s<>\"'\]\)]+"
)
_BARE_DOMAIN_REGEX = re.compile(
    r"(?i)\b(?:[a-z0-9-]+\.)+(?:bank\.in|co\.in|org\.in|gov\.in|nic\.in|sbi|com|in|xyz|top|click|tk|ml|ga|cf|gq|shop|zip|mov|cfd|sbs|buzz|icu|live|online|site|loan|vip|info|club|ly|net|org|travel|me|cc|ws|co|ai|io|app|gle)(?:/[^\s<>\"'\]\)]*)?\b"
)
_ACTION_REQUEST_REGEX = re.compile(
    r"(?i)\b(update|verify|click|login|sign\s*in|pay|download|install|claim|complete|reactivate)\b"
)
_PERSONAL_UPI_EMAIL_HINT_REGEX = re.compile(
    r"(?i)(?:@gmail\.com|@yahoo\.com|@outlook\.com|@hotmail\.com|@rediffmail\.com|personal\s+upi)"
)
_PERSONAL_UPI_HANDLE_REGEX = re.compile(
    r"(?i)\b[a-z][a-z0-9._-]{2,}\d{1,4}@(?:okaxis|okicici|okhdfcbank|oksbi|ybl|ibl|axl|paytm)\b"
)
_GSTIN_INLINE_REGEX = re.compile(r"\b([0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][1-9A-Z]Z[0-9A-Z]?)\b")

MATH_TOLERANCE = Decimal("2.0")
MAX_URL_INDICATORS = 3


def validate_gstin_checksum(gstin: str) -> tuple[bool, str | None]:
    """Validate Indian GSTIN format, state code, and mod-36 check digit (15th char)."""
    normalized = gstin.strip().upper()
    if not GSTIN_REGEX.fullmatch(normalized):
        return (
            False,
            f"Invalid GSTIN format '{normalized}' (length {len(normalized)}; expected 15-character pattern like 27ABCDE1234F1Z0).",
        )
    state_code = int(normalized[:2])
    if not (1 <= state_code <= 38 or state_code in (97, 99)):
        return (
            False,
            f"Invalid GSTIN state code '{normalized[:2]}' in '{normalized}' (expected 01-38, 97, or 99).",
        )
    factor = 1
    total = 0
    for ch in normalized[:14]:
        code_point = _GSTIN_CHARSET.index(ch)
        digit = factor * code_point
        factor = 2 if factor == 1 else 1
        total += (digit // 36) + (digit % 36)
    expected_char = _GSTIN_CHARSET[(36 - (total % 36)) % 36]
    if normalized[14] != expected_char:
        return (
            False,
            f"GSTIN check digit mismatch in '{normalized}' (found '{normalized[14]}', expected '{expected_char}').",
        )
    return True, None


def _confusable_skeleton(label: str) -> str:
    """Fold common ASCII lookalikes (0->o, 1->l, 5->s, 3->e, rn->m, vv->w) for typosquat checks."""
    s = label.lower()
    s = s.replace("rn", "m").replace("vv", "w")
    return s.translate(str.maketrans("0153", "olse"))


def _edit_distance_le_one(a: str, b: str) -> bool:
    """Return True iff Levenshtein edit distance between a and b is <= 1."""
    if abs(len(a) - len(b)) > 1:
        return False
    if a == b:
        return True
    if len(a) == len(b):
        return sum(1 for x, y in zip(a, b) if x != y) == 1
    if len(a) > len(b):
        a, b = b, a
    i = j = diffs = 0
    while i < len(a) and j < len(b):
        if a[i] == b[j]:
            i += 1
            j += 1
        else:
            diffs += 1
            if diffs > 1:
                return False
            j += 1
    return True


def _looks_like_typosquat(host: str) -> bool:
    """Detect ASCII lookalike/typosquatting domains mimicking official Indian banking/gov brands."""
    if not host or is_official_indian_domain(host):
        return False
    labels = [tok for tok in re.split(r"[.-]", host.lower()) if tok]
    for label in labels:
        if label in _SHORT_BRAND_CONFUSABLES:
            return True
        if len(label) < 5:
            continue
        skel = _confusable_skeleton(label)
        for stem in _TYPOSQUAT_STEMS:
            stem_skel = _confusable_skeleton(stem)
            # Exact match after folding 0->o / 1->l / rn->m, OR 1-char edit on stems >= 6 chars
            if skel == stem_skel and label != stem:
                return True
            if len(stem) >= 6 and len(label) >= 6 and _edit_distance_le_one(skel, stem_skel):
                return True
    return False


def _host_has_brand_token(host: str) -> bool:
    """Match brand keywords on label/hyphen boundaries to avoid substring false positives like company.com."""
    labels = [token for token in re.split(r"[.-]", host.lower()) if token]
    if any(label in TARGETED_BRAND_KEYWORDS for label in labels):
        return True
    return any(brand in host.lower() for brand in _COMPOUND_BRAND_SUBSTRINGS)


def _has_homoglyph_or_punycode(host: str) -> bool:
    """Detect IDN punycode or non-ASCII lookalike characters in a hostname."""
    if not host:
        return False
    if "xn--" in host.lower():
        return True
    return any(ord(ch) > 127 for ch in host)


def _host_matches_impersonated_signals(host: str, signals: Iterable[str]) -> bool:
    """Check whether a specific URL host relates to any brand impersonation signal."""
    low_host = host.lower()
    for sig in signals:
        for token in re.findall(r"[a-z0-9]{3,}", sig.lower()):
            if token in ("bank", "india", "official", "customer", "care", "kyc", "fraud", "sms", "call", "fake"):
                continue
            if token in low_host:
                return True
    return False


def _extract_candidate_urls(
    evidence: ExtractedEvidence,
    raw_text: str,
    extra_urls: Iterable[str] = (),
) -> list[str]:
    """Combine extracted URLs with regex-parsed URLs from raw text, avoiding path/userinfo leaks."""
    candidates: list[str] = []
    seen: set[str] = set()
    unescaped = html.unescape(raw_text)

    def _add(item: str) -> None:
        cleaned = item.strip().rstrip(".,;!?)\"'")
        if cleaned and not cleaned.lower().startswith("upi://") and cleaned not in seen:
            seen.add(cleaned)
            candidates.append(cleaned)

    for url in evidence.urls_found:
        _add(url)
    for url in extra_urls:
        _add(url)

    # Extract full URLs first and mask their spans so path/userinfo text (e.g. evil.xyz/sbi.co.in)
    # is never re-extracted as a standalone official bare domain.
    masked_chars = list(unescaped)
    for m in _URL_EXTRACT_REGEX.finditer(unescaped):
        _add(m.group(0))
        for i in range(m.start(), m.end()):
            masked_chars[i] = " "
    masked_text = "".join(masked_chars)

    for m in _BARE_DOMAIN_REGEX.finditer(masked_text):
        start = m.start()
        if start > 0 and masked_text[start - 1] in ("@", "/", "."):
            continue
        _add(m.group(0))
    return candidates


def extract_deterministic_artifacts(
    evidence: ExtractedEvidence,
    raw_text: str,
    extra_urls: Iterable[str] = (),
) -> tuple[list[str], list[str], list[str]]:
    """Merge Gemini-extracted URLs, UPI handles, and phone numbers with regex matches for reporting."""
    unescaped = html.unescape(raw_text)
    urls = _extract_candidate_urls(evidence, raw_text, extra_urls=extra_urls)
    for link in _UPI_DEEP_LINK_REGEX.findall(unescaped):
        cleaned = link.strip().rstrip(".,;!?)\"'")
        if cleaned and cleaned not in urls:
            urls.append(cleaned)
    for link in evidence.urls_found:
        if link.lower().startswith("upi://") and link not in urls:
            urls.append(link)

    upis: list[str] = list(dict.fromkeys(u.strip() for u in evidence.upi_ids_found if u.strip()))
    for candidate in _UPI_ID_REGEX.findall(unescaped):
        if not candidate.lower().endswith(
            (".com", ".in", ".org", ".net", ".xyz", ".top", ".gov", ".info", ".online", ".site", ".io", ".me")
        ) and candidate not in upis:
            upis.append(candidate)

    phones: list[str] = list(
        dict.fromkeys(p.strip() for p in evidence.phone_numbers_found if p.strip())
    )
    for match in _PHONE_EXTRACT_REGEX.findall(unescaped):
        cleaned = match.strip()
        if cleaned not in phones:
            phones.append(cleaned)

    return urls, upis, phones


def _parse_host(raw_url: str) -> str:
    """Safely parse hostname using urllib.parse.urlparse without any network I/O."""
    candidate = raw_url if "://" in raw_url else f"https://{raw_url}"
    parsed = urlparse(candidate)
    host = (parsed.hostname or "").lower().rstrip(".")
    return host


def is_official_indian_domain(host: str) -> bool:
    """Return True only when host equals or is a true subdomain of an allowlisted domain."""
    if not host or _has_homoglyph_or_punycode(host):
        return False
    for allowed in OFFICIAL_INDIAN_DOMAINS:
        if host == allowed or host.endswith(f".{allowed}"):
            return True
    return False


def _is_raw_ip(host: str) -> bool:
    if not host:
        return False
    try:
        ipaddress.ip_address(host)
        return True
    except ValueError:
        return False


def _inspect_upi_deep_links(
    raw_text: str,
    evidence_urls: Iterable[str] = (),
) -> list[RuleIndicator]:
    """Parse upi://pay, collect, and mandate links locally (zero network I/O) to surface hidden debit traps."""
    indicators: list[RuleIndicator] = []
    seen: set[str] = set()
    sources = list(_UPI_DEEP_LINK_REGEX.findall(html.unescape(raw_text)))
    for u in evidence_urls:
        unescaped_u = html.unescape(u)
        if unescaped_u.lower().startswith(("upi://pay?", "upi://collect?", "upi://mandate?")):
            sources.append(unescaped_u)

    for match in sources:
        cleaned = match.strip().rstrip(".,;!?)\"'")
        if cleaned in seen:
            continue
        seen.add(cleaned)
        parsed = urlparse(cleaned)
        action_kind = parsed.netloc.lower()
        params = parse_qs(parsed.query)
        payee = (params.get("pa") or ["unknown"])[0]
        name = (params.get("pn") or [""])[0]
        amount = (params.get("am") or [""])[0]
        note = (params.get("tn") or [""])[0]

        combined_note = f"{name} {note}".lower()
        is_mandate = action_kind == "mandate"
        deceptive = any(
            kw in combined_note
            for kw in ("refund", "receive", "cashback", "kyc", "reward", "prize", "credit", "claim", "lottery")
        )
        details = [f"type=upi://{action_kind}", f"payee={payee}"]
        if name:
            details.append(f"name={name}")
        if amount:
            details.append(f"amount=₹{amount}")
        if note:
            details.append(f"note={note}")
        summary = ", ".join(details)

        if is_mandate:
            title = (
                "Deceptive UPI AutoPay Mandate Link"
                if deceptive
                else "Embedded UPI AutoPay Mandate Link (Recurring Debit)"
            )
            explanation = (
                "A `upi://mandate` link sets up recurring automatic debits (AutoPay) from your account—"
                "never a refund or incoming credit. Decline it unless you intentionally initiated a subscription."
            )
            severity = "high" if deceptive else "medium"
        else:
            title = (
                "Deceptive UPI Payment Deep Link"
                if deceptive
                else "Embedded UPI Payment Link (Verify Payee & Amount)"
            )
            explanation = (
                "A `upi://pay` / `upi://collect` link initiates an outgoing debit from your account—never a refund or incoming credit. "
                "Verify the payee VPA, name, and amount carefully inside your UPI app before authorizing."
            )
            severity = "high" if deceptive else "medium"

        indicators.append(
            RuleIndicator(
                code="suspicious_upi_deeplink",
                title=title,
                severity=severity,  # type: ignore[arg-type]
                evidence=summary,
                explanation=explanation,
            )
        )
    return indicators


def audit_invoice(evidence: ExtractedEvidence) -> InvoiceAuditResult | None:
    """Run deterministic GSTIN checksum, slab, and Decimal arithmetic checks on invoice data."""
    inv = evidence.invoice_data
    if inv is None or not inv.is_invoice:
        return None

    discrepancies: list[str] = []
    gstin_valid_format: bool | None = None

    if inv.gstin is not None and inv.gstin.strip():
        is_valid, reason = validate_gstin_checksum(inv.gstin)
        gstin_valid_format = is_valid
        if not is_valid and reason:
            discrepancies.append(reason)

    math_checked = False

    def _to_decimal(val: float | None) -> Decimal | None:
        if val is None:
            return None
        try:
            return Decimal(str(val))
        except (InvalidOperation, ValueError):
            return None

    line_decimals: list[Decimal] = []
    for item in inv.line_item_totals:
        d = _to_decimal(item)
        if d is not None:
            if d < 0:
                discrepancies.append(f"Negative line item amount detected (₹{d:,.2f}).")
            line_decimals.append(d)

    subtotal = _to_decimal(inv.stated_subtotal)
    tax_amount = _to_decimal(inv.stated_tax_amount)
    tax_rate = _to_decimal(inv.stated_tax_rate_percent)
    grand_total = _to_decimal(inv.stated_grand_total)

    if subtotal is not None and subtotal < 0:
        discrepancies.append(f"Negative stated subtotal detected (₹{subtotal:,.2f}).")
    if tax_amount is not None and tax_amount < 0:
        discrepancies.append(f"Negative stated tax amount detected (₹{tax_amount:,.2f}).")
    if grand_total is not None and grand_total < 0:
        discrepancies.append(f"Negative stated grand total detected (₹{grand_total:,.2f}).")

    if tax_rate is not None and tax_rate not in _VALID_GST_SLABS:
        rate_str = f"{tax_rate.normalize():f}"
        discrepancies.append(
            f"Unusual GST rate {rate_str}% (standard Indian GST slabs are 0%, 0.25%, 3%, 5%, 12%, 18%, 28%)."
        )

    if line_decimals and subtotal is not None:
        math_checked = True
        computed_sub = sum(line_decimals, Decimal("0"))
        if abs(computed_sub - subtotal) > MATH_TOLERANCE:
            discrepancies.append(
                f"Line items sum to ₹{computed_sub:,.2f}, which differs from stated subtotal ₹{subtotal:,.2f}."
            )

    if subtotal is not None and tax_rate is not None and tax_amount is not None:
        math_checked = True
        expected_tax = (subtotal * tax_rate) / Decimal("100")
        if abs(expected_tax - tax_amount) > MATH_TOLERANCE:
            rate_str = f"{tax_rate.normalize():f}"
            discrepancies.append(
                f"{rate_str}% tax on subtotal ₹{subtotal:,.2f} equals ₹{expected_tax:,.2f}, not stated tax ₹{tax_amount:,.2f}."
            )

    if subtotal is not None and tax_amount is not None and grand_total is not None:
        math_checked = True
        expected_total = subtotal + tax_amount
        if abs(expected_total - grand_total) > MATH_TOLERANCE:
            discrepancies.append(
                f"Subtotal (₹{subtotal:,.2f}) + tax (₹{tax_amount:,.2f}) equals ₹{expected_total:,.2f}, which does not match stated grand total ₹{grand_total:,.2f}."
            )

    return InvoiceAuditResult(
        gstin_valid_format=gstin_valid_format,
        math_checked=math_checked,
        discrepancies=discrepancies,
    )


def build_fallback_evidence(normalized_text: str) -> ExtractedEvidence:
    """Build deterministic fallback ExtractedEvidence when Gemini is unavailable."""
    urls = [u.strip().rstrip(".,;!?)\"'") for u in _URL_EXTRACT_REGEX.findall(normalized_text)]
    upis = [
        u
        for u in _UPI_ID_REGEX.findall(normalized_text)
        if not u.lower().endswith((".com", ".in", ".org", ".net", ".xyz"))
    ]
    phones = _PHONE_EXTRACT_REGEX.findall(normalized_text)
    gstin_match = _GSTIN_INLINE_REGEX.search(normalized_text.upper())
    is_invoice = bool(
        re.search(r"(?i)\b(tax\s+invoice|invoice\s*#|gstin|subtotal|grand\s+total)\b", normalized_text)
    )
    invoice_data = (
        InvoiceExtractedData(
            is_invoice=True,
            gstin=gstin_match.group(1) if gstin_match else None,
        )
        if is_invoice
        else None
    )
    return ExtractedEvidence(
        input_summary="Analyzed using deterministic safety rules (AI extraction temporarily unavailable).",
        urls_found=list(dict.fromkeys(urls)),
        upi_ids_found=list(dict.fromkeys(upis)),
        phone_numbers_found=list(dict.fromkeys(phones)),
        invoice_data=invoice_data,
        uncertainties=[
            "Gemini AI extraction was temporarily unavailable, so only deterministic rules, URL parsing, and GSTIN checks ran."
        ],
    )


def _first_matching_quote(quotes: Iterable[str], fallback: str) -> str:
    for q in quotes:
        if q and q.strip():
            return q.strip()
    return fallback


def evaluate_rules(
    evidence: ExtractedEvidence,
    raw_text: str = "",
    *,
    extra_urls: Iterable[str] = (),
    pdf_suspicious_actions: Iterable[str] = (),
) -> tuple[list[RuleIndicator], list[str], InvoiceAuditResult | None]:
    """Run all deterministic fraud indicators and return (indicators, safe_signals, invoice_audit)."""
    indicators: list[RuleIndicator] = []
    safe_signals: list[str] = []

    # 1. PIN to receive money
    pin_receive_match = _PIN_TO_RECEIVE_REGEX.search(raw_text)
    if evidence.asks_pin_to_receive_money or pin_receive_match:
        quote = (
            pin_receive_match.group(0)
            if pin_receive_match
            else _first_matching_quote(
                evidence.evidence_spans, "Requests UPI PIN or QR scan to receive money"
            )
        )
        indicators.append(
            RuleIndicator(
                code="pin_to_receive_money",
                title="UPI PIN / QR Requested to Receive Money",
                severity="high",
                evidence=quote,
                explanation=(
                    "You NEVER need to enter a UPI PIN or scan a QR code to receive money or refunds. "
                    "Entering a PIN always authorizes an outgoing debit from your account."
                ),
            )
        )

    # 2. OTP / Credential / Password request (stripping legitimate bank security warnings first)
    cleaned_for_cred = _CREDENTIAL_WARNING_REGEX.sub(" ", raw_text)
    cred_match = _CREDENTIAL_REQUEST_REGEX.search(cleaned_for_cred)
    if evidence.asks_otp_pin_password or cred_match:
        quote = (
            cred_match.group(0)
            if cred_match
            else _first_matching_quote(
                evidence.evidence_spans, "Asks for OTP, PIN, CVV, or banking password"
            )
        )
        indicators.append(
            RuleIndicator(
                code="otp_or_credential_request",
                title="OTP, PIN, or Banking Credential Solicitation",
                severity="high",
                evidence=quote,
                explanation=(
                    "Legitimate banks, UPI apps, and government agencies never ask you to share OTPs, "
                    "CVV numbers, ATM PINs, or netbanking passwords."
                ),
            )
        )

    # 3. Remote access app request
    remote_match = _REMOTE_ACCESS_REGEX.search(raw_text)
    if evidence.asks_remote_screen_share or remote_match:
        quote = (
            remote_match.group(0)
            if remote_match
            else _first_matching_quote(
                evidence.evidence_spans, "Requests remote access or screen-sharing tool"
            )
        )
        indicators.append(
            RuleIndicator(
                code="remote_access_app_request",
                title="Remote Access or Screen-Sharing Request",
                severity="high",
                evidence=quote,
                explanation=(
                    "Fraudsters use apps like AnyDesk, TeamViewer, QuickSupport, or RustDesk to view OTPs "
                    "and take over banking sessions during fake KYC or refund calls."
                ),
            )
        )

    # 4. Voice phishing (vishing) coercion / authority impersonation
    vishing_match = _VISHING_COERCION_REGEX.search(raw_text)
    if evidence.vishing_coercion_detected or vishing_match:
        quote = (
            vishing_match.group(0)
            if vishing_match
            else _first_matching_quote(
                evidence.evidence_spans,
                "Voice-phishing (vishing) coercion or authority impersonation detected",
            )
        )
        indicators.append(
            RuleIndicator(
                code="vishing_coercion_or_impersonation",
                title="Voice Phishing (Vishing) Coercion or Impersonation",
                severity="high",
                evidence=quote,
                explanation=(
                    "Scammers impersonate Police, CBI, ED, Customs, TRAI, or Bank fraud desks over voice/video calls "
                    "using fake 'Digital Arrest' warrants, 'press 1 to avoid SIM block' IVRs, secrecy demands ('do not hang up or tell family'), "
                    "or requests to move money to a 'safe/RBI verification account'. Real authorities never do this—hang up immediately."
                ),
            )
        )

    # 5. Suspicious APK sideload link
    apk_match = _APK_LINK_REGEX.search(raw_text)
    if apk_match:
        indicators.append(
            RuleIndicator(
                code="suspicious_apk_download",
                title="Unofficial APK App Download Prompt",
                severity="high",
                evidence=apk_match.group(0),
                explanation=(
                    "Scammers distribute malicious `.apk` files (disguised as electricity bills, traffic challans, "
                    "or bank KYC updates) to hijack SMS OTPs. Install apps only from official app stores."
                ),
            )
        )

    # 6. Embedded UPI deep link (pay / collect / mandate)
    indicators.extend(_inspect_upi_deep_links(raw_text, evidence_urls=[*evidence.urls_found, *extra_urls]))

    # 7. Active/scripted PDF actions (JavaScript, Launch, OpenAction, EmbeddedFile)
    pdf_actions = sorted({a.strip() for a in pdf_suspicious_actions if a and a.strip()})
    if pdf_actions:
        high_risk_pdf = any(a in ("JavaScript", "JS", "Launch") for a in pdf_actions)
        indicators.append(
            RuleIndicator(
                code="suspicious_pdf_action",
                title="Active Script or Embedded Action in PDF",
                severity="high" if high_risk_pdf else "medium",
                evidence=f"PDF contains: {', '.join(pdf_actions)}",
                explanation=(
                    "Legitimate bank statements and vendor invoices rarely embed JavaScript, auto-open actions, "
                    "or executable launch triggers inside PDF files. Do not click buttons or run prompts inside this document."
                ),
            )
        )

    # 8. Investment / IPO / prepaid task scam cues
    invest_match = _INVESTMENT_TASK_SCAM_REGEX.search(raw_text)
    if invest_match:
        indicators.append(
            RuleIndicator(
                code="investment_or_task_scam",
                title="Guaranteed-Return Investment or Prepaid Task Scam",
                severity="medium",
                evidence=invest_match.group(0),
                explanation=(
                    "Scammers lure victims with 'guaranteed daily profits', fake VIP stock/IPO/crypto groups, "
                    "or Telegram/WhatsApp prepaid tasks, then lock funds behind bogus withdrawal or deposit fees."
                ),
            )
        )

    # 9. Urgency or fear manipulation
    urgency_match = _URGENCY_REGEX.search(raw_text)
    if evidence.urgency_or_threat_present or urgency_match:
        quote = _first_matching_quote(
            evidence.urgency_quotes,
            urgency_match.group(0)
            if urgency_match
            else _first_matching_quote(evidence.evidence_spans, "Urgent threat or deadline detected"),
        )
        indicators.append(
            RuleIndicator(
                code="urgency_or_fear_manipulation",
                title="Artificial Urgency or Fear Manipulation",
                severity="medium",
                evidence=quote,
                explanation=(
                    "Scammers create panic—such as account freezes, KYC expiry in hours, disconnection threats, "
                    "or fake police/digital-arrest/customs claims—to rush victims into acting without verifying."
                ),
            )
        )

    # 10. Suspicious or lookalike URLs (evaluate all distinct hosts without short-circuiting)
    urls = _extract_candidate_urls(evidence, raw_text, extra_urls=extra_urls)
    official_hosts_seen: list[str] = []
    flagged_hosts_seen: set[str] = set()
    url_indicator_count = 0

    for url in urls:
        host = _parse_host(url)
        if not host:
            continue
        if is_official_indian_domain(host):
            official_hosts_seen.append(host)
            continue
        if host in flagged_hosts_seen or url_indicator_count >= MAX_URL_INDICATORS:
            continue

        is_suspicious_tld = any(host.endswith(tld) for tld in SUSPICIOUS_TLDS)
        is_shortener = host in URL_SHORTENERS or any(
            host.endswith(f".{s}") for s in URL_SHORTENERS
        )
        is_ip = _is_raw_ip(host)
        is_homoglyph = _has_homoglyph_or_punycode(host)
        is_typosquat = _looks_like_typosquat(host)
        brand_in_host = _host_has_brand_token(host)
        host_matches_signal = _host_matches_impersonated_signals(
            host, evidence.brand_impersonation_signals
        )
        has_impersonation = brand_in_host or is_typosquat or host_matches_signal
        has_action = bool(evidence.requested_action) or bool(
            _ACTION_REQUEST_REGEX.search(raw_text)
        )

        if (
            is_homoglyph
            or is_typosquat
            or has_impersonation
            or is_suspicious_tld
            or is_ip
            or (is_shortener and has_action)
        ):
            reasons: list[str] = []
            if is_homoglyph:
                reasons.append("uses punycode or non-ASCII homoglyph characters")
            if is_typosquat:
                reasons.append("closely mimics an official Indian banking or government domain (lookalike spelling)")
            if has_impersonation and not is_typosquat:
                reasons.append("does not belong to an official bank/government domain while referencing a trusted brand")
            if is_suspicious_tld:
                reasons.append("uses a high-risk disposable TLD")
            if is_ip:
                reasons.append("uses a raw IP address instead of a verified domain")
            if is_shortener:
                reasons.append("uses a URL shortener or redirect link to mask the true destination")
            indicators.append(
                RuleIndicator(
                    code="suspicious_or_lookalike_url",
                    title="Suspicious or Lookalike Verification URL",
                    severity="high",
                    evidence=url,
                    explanation=(
                        f"The domain '{host}' " + " and ".join(reasons) + ". Do not open or enter credentials on this link."
                    ),
                )
            )
            flagged_hosts_seen.add(host)
            url_indicator_count += 1
        elif has_action:
            indicators.append(
                RuleIndicator(
                    code="suspicious_or_lookalike_url",
                    title="Unverified External Action Link",
                    severity="medium",
                    evidence=url,
                    explanation=(
                        f"The link points to unverified external host '{host}' alongside an action request. "
                        "Navigate to the organization's official website manually instead of clicking this link."
                    ),
                )
            )
            flagged_hosts_seen.add(host)
            url_indicator_count += 1

    # 11. Invoice GSTIN checksum & math mismatch
    invoice_audit = audit_invoice(evidence)
    if invoice_audit is not None and invoice_audit.discrepancies:
        indicators.append(
            RuleIndicator(
                code="invoice_gst_and_math_mismatch",
                title="Invoice GSTIN or Arithmetic Discrepancy",
                severity="high",
                evidence=" | ".join(invoice_audit.discrepancies),
                explanation=(
                    "Deterministic checks found GSTIN format/state-code/check-digit errors and/or arithmetic discrepancies "
                    "in subtotal, tax slab, or grand total—strong signs of a forged or doctored invoice."
                ),
            )
        )

    # 12. Payment beneficiary mismatch
    corporate_invoice_personal_pay = bool(
        evidence.invoice_data
        and evidence.invoice_data.is_invoice
        and evidence.invoice_data.vendor_name
        and (
            _PERSONAL_UPI_EMAIL_HINT_REGEX.search(raw_text)
            or _PERSONAL_UPI_HANDLE_REGEX.search(raw_text)
        )
    )
    if evidence.payment_beneficiary_mismatch or corporate_invoice_personal_pay:
        upi_or_hint = (
            evidence.upi_ids_found[0]
            if evidence.upi_ids_found
            else _first_matching_quote(
                evidence.evidence_spans,
                "Payment requested to mismatched/personal beneficiary account",
            )
        )
        indicators.append(
            RuleIndicator(
                code="beneficiary_mismatch",
                title="Payment Beneficiary Mismatch",
                severity="medium",
                evidence=upi_or_hint,
                explanation=(
                    "The requested payment handle or recipient does not match the claimed business or vendor identity "
                    "(for example, a corporate invoice asking payment to a personal UPI handle or personal email)."
                ),
            )
        )

    triggered_codes = {ind.code for ind in indicators}
    if "pin_to_receive_money" not in triggered_codes and "otp_or_credential_request" not in triggered_codes:
        safe_signals.append("No OTP, PIN, or secret credential request detected")
    if "remote_access_app_request" not in triggered_codes:
        safe_signals.append("No remote-access or screen-sharing request detected")
    if (
        "suspicious_or_lookalike_url" not in triggered_codes
        and "suspicious_apk_download" not in triggered_codes
        and "suspicious_upi_deeplink" not in triggered_codes
    ):
        if official_hosts_seen:
            safe_signals.append(
                f"Referenced domain matches official Indian allowlist ({', '.join(dict.fromkeys(official_hosts_seen))})"
            )
        else:
            safe_signals.append("No suspicious or lookalike links found")
    if (
        "urgency_or_fear_manipulation" not in triggered_codes
        and "vishing_coercion_or_impersonation" not in triggered_codes
    ):
        safe_signals.append("No coercive threat or artificial urgency detected")

    return indicators, safe_signals, invoice_audit
