"""Combines Gemini evidence, deterministic rules, grounding, and 1930 draft into AnalysisResponse."""

from collections.abc import Iterable
from typing import Literal
import uuid

from app.config import Settings
from app.i18n import (
    get_disclaimer,
    get_heuristic_label,
    localize_indicators,
    localize_recommended_actions,
    localize_report_draft,
    localize_safe_signals,
    normalize_language,
)
from app.rules_engine import (
    detect_script_language,
    evaluate_rules,
    extract_all_artifacts,
)
from app.schemas import (
    AnalysisResponse,
    ExtractedArtifacts,
    ExtractedEvidence,
    IncidentReportDraft,
    RuleIndicator,
    VerificationResult,
)

SAFETY_DISCLAIMER = (
    "KavachPay AI is a heuristic fraud-triage decision-support tool, not a calibrated fraud probability "
    "or legal determination. It never initiates, blocks, or reverses payments. Verify independently through "
    "official bank or merchant channels before transacting."
)


def derive_risk_category(
    indicators: list[RuleIndicator],
    evidence: ExtractedEvidence,
) -> tuple[Literal["HIGH_RISK", "VERIFY_INDEPENDENTLY", "SAFE_LOOKING"], str, str]:
    """Derive deterministic risk category, label, and derivation rule explanation."""
    high_count = sum(1 for ind in indicators if ind.severity == "high")
    medium_count = sum(1 for ind in indicators if ind.severity == "medium")

    if high_count >= 1:
        return (
            "HIGH_RISK",
            "High Risk Indicators Detected",
            f"Derived HIGH_RISK because {high_count} high-severity rule(s) triggered.",
        )
    if medium_count >= 2:
        return (
            "HIGH_RISK",
            "High Risk Indicators Detected",
            f"Derived HIGH_RISK because {medium_count} medium-severity rules triggered simultaneously.",
        )
    if medium_count == 1 or (
        bool(evidence.uncertainties)
        and bool(evidence.claimed_organization or evidence.urls_found or evidence.upi_ids_found)
    ):
        reason = (
            "1 medium-severity rule triggered."
            if medium_count == 1
            else "unresolved uncertainties accompany an external organization/payment claim."
        )
        return (
            "VERIFY_INDEPENDENTLY",
            "Verify Independently Before Acting",
            f"Derived VERIFY_INDEPENDENTLY because {reason}",
        )
    return (
        "SAFE_LOOKING",
        "No Known Fraud Indicators Detected",
        "Derived SAFE_LOOKING because 0 risk rules triggered (absence of indicators does not guarantee safety).",
    )


def build_recommended_actions(
    risk_category: Literal["HIGH_RISK", "VERIFY_INDEPENDENTLY", "SAFE_LOOKING"],
    indicators: list[RuleIndicator],
) -> list[str]:
    """Produce concise actionable safety guidance tailored to the triage outcome."""
    codes = {ind.code for ind in indicators}
    actions: list[str] = []

    if risk_category == "HIGH_RISK":
        if "vishing_coercion_or_impersonation" in codes:
            actions.append(
                "HANG UP IMMEDIATELY if you are still on the call or video call. No real Police, CBI, ED, TRAI, or bank officer conducts 'Digital Arrest', orders you not to disconnect, or asks you to transfer money to a 'safe/verification account'."
            )
        actions.append("Do NOT send money, scan QR codes, click links, or share OTPs/PINs.")
        if "remote_access_app_request" in codes:
            actions.append(
                "Uninstall any remote-access app (AnyDesk, TeamViewer, QuickSupport, RustDesk) immediately if installed on someone's instruction."
            )
        if "invoice_gst_and_math_mismatch" in codes or "beneficiary_mismatch" in codes:
            actions.append(
                "Contact the vendor using an independently verified phone number or email from prior official records before releasing payment."
            )
        actions.append(
            "If you have already shared credentials or transferred funds, call the National Cybercrime Helpline 1930 immediately and freeze your bank/UPI account."
        )
        actions.append("Block and report the sender on WhatsApp/SMS/UPI app, file at cybercrime.gov.in, and report suspected fraud communications on Chakshu (sancharsaathi.gov.in).")
    elif risk_category == "VERIFY_INDEPENDENTLY":
        actions.append("Do not act directly on links, phone numbers, or UPI handles inside this message.")
        actions.append(
            "Open your bank/UPI app directly or visit the official website by typing the verified domain manually."
        )
        actions.append("Confirm any payment or KYC request via an independent official customer care channel.")
    else:
        actions.append(
            "No common scam indicators were triggered, but always cross-check transaction alerts inside your official banking or UPI app."
        )
        actions.append(
            "If an alert describes a transaction you did not authorize, contact your bank immediately using the official helpline on the back of your debit/credit card."
        )
    return actions


def build_report_draft(
    risk_category: Literal["HIGH_RISK", "VERIFY_INDEPENDENTLY", "SAFE_LOOKING"],
    evidence: ExtractedEvidence,
    indicators: list[RuleIndicator],
    *,
    merged_urls: list[str] | None = None,
    merged_upis: list[str] | None = None,
    merged_phones: list[str] | None = None,
) -> IncidentReportDraft | None:
    """Create a 1930 / cybercrime.gov.in draft summary merging Gemini and regex artifacts."""
    if risk_category == "SAFE_LOOKING":
        return None

    org = evidence.claimed_organization or "Unknown / Unverified Entity"
    url_list = merged_urls if merged_urls is not None else evidence.urls_found
    upi_list = merged_upis if merged_upis is not None else evidence.upi_ids_found
    phone_list = merged_phones if merged_phones is not None else evidence.phone_numbers_found
    urls = ", ".join(url_list) if url_list else "None observed"
    upis = ", ".join(upi_list) if upi_list else "None observed"
    phones = ", ".join(phone_list) if phone_list else "None observed"
    indicator_lines = "\n".join(
        f"- [{ind.severity.upper()}] {ind.title}: {ind.evidence}"
        for ind in indicators
    ) or "- Unresolved suspicious claim requiring verification"

    subject = f"Suspected Financial Scam / Phishing Triage Report ({org})"
    body = (
        "Incident Type: Suspected Digital Payment / Phishing / Invoice Fraud\n"
        f"Triage Category: {risk_category}\n"
        f"Claimed Organization/Sender: {org}\n"
        f"Summary: {evidence.input_summary}\n"
        f"Observed URLs: {urls}\n"
        f"Observed UPI IDs: {upis}\n"
        f"Observed Phone Numbers: {phones}\n\n"
        "Detected Risk Indicators:\n"
        f"{indicator_lines}\n\n"
        "Action Requested: Please log this suspected fraud attempt for blocking/investigation. "
        "Attach original screenshots, SMS headers, UTR/transaction ID (if any), and bank statement."
    )
    return IncidentReportDraft(
        helpline="1930 / cybercrime.gov.in",
        subject=subject,
        body=body,
    )


def build_analysis_response(
    *,
    input_description: str,
    evidence: ExtractedEvidence,
    raw_text: str,
    verification: VerificationResult,
    settings: Settings,
    status: Literal["completed", "partial_fallback"] = "completed",
    agent_thinking: str | None = None,
    language: str = "en",
    extra_urls: Iterable[str] = (),
    pdf_suspicious_actions: Iterable[str] = (),
) -> AnalysisResponse:
    """Assemble final AnalysisResponse with full transparent decision trace and localization."""
    lang = normalize_language(language)
    extra_url_list = list(extra_urls)
    pdf_action_list = list(pdf_suspicious_actions)
    raw_indicators, raw_safe_signals, invoice_audit = evaluate_rules(
        evidence,
        raw_text=raw_text,
        extra_urls=extra_url_list,
        pdf_suspicious_actions=pdf_action_list,
    )
    risk_category, raw_heuristic_label, derivation_reason = derive_risk_category(
        raw_indicators, evidence
    )
    codes = {ind.code for ind in raw_indicators}
    merged_urls, merged_upis, merged_phones, merged_gstins, merged_ifscs, merged_sms_headers = (
        extract_all_artifacts(
            evidence,
            raw_text,
            extra_urls=extra_url_list,
        )
    )
    detected_lang = detect_script_language(raw_text)
    extracted_artifacts = ExtractedArtifacts(
        urls=merged_urls,
        upi_ids=merged_upis,
        phone_numbers=merged_phones,
        gstins=merged_gstins,
        ifsc_codes=merged_ifscs,
        sms_headers=merged_sms_headers,
    )
    raw_recommended_actions = build_recommended_actions(risk_category, raw_indicators)
    raw_report_draft = build_report_draft(
        risk_category,
        evidence,
        raw_indicators,
        merged_urls=merged_urls,
        merged_upis=merged_upis,
        merged_phones=merged_phones,
    )

    indicators = localize_indicators(raw_indicators, lang)
    safe_signals = localize_safe_signals(raw_safe_signals, lang)
    heuristic_label = get_heuristic_label(risk_category, lang, raw_heuristic_label)
    recommended_actions = localize_recommended_actions(
        risk_category, codes, lang, raw_recommended_actions
    )
    disclaimer = get_disclaimer(lang, SAFETY_DISCLAIMER)

    org = evidence.claimed_organization or "Unknown / Unverified Entity"
    urls = ", ".join(merged_urls) if merged_urls else "None observed"
    upis = ", ".join(merged_upis) if merged_upis else "None observed"
    phones = ", ".join(merged_phones) if merged_phones else "None observed"
    indicator_lines = (
        "\n".join(
            f"- [{ind.severity.upper()}] {ind.title}: {ind.evidence}"
            for ind in indicators
        )
        or "- Unresolved suspicious claim requiring verification"
    )
    report_draft = localize_report_draft(
        raw_report_draft,
        risk_category=risk_category,
        org=org,
        summary=evidence.input_summary,
        urls=urls,
        upis=upis,
        phones=phones,
        indicator_lines=indicator_lines,
        language=lang,
    )

    extracted_highlights: list[str] = []
    if evidence.claimed_organization:
        extracted_highlights.append(f"claimed_org={evidence.claimed_organization}")
    if evidence.urls_found:
        extracted_highlights.append(f"urls={len(evidence.urls_found)}")
    if evidence.upi_ids_found:
        extracted_highlights.append(f"upi_ids={len(evidence.upi_ids_found)}")
    if evidence.invoice_data and evidence.invoice_data.is_invoice:
        extracted_highlights.append("invoice_detected=true")
    highlights_str = ", ".join(extracted_highlights) if extracted_highlights else "general message content"

    triggered_str = (
        ", ".join(f"{ind.code} ({ind.severity})" for ind in indicators)
        if indicators
        else "none"
    )
    if invoice_audit is not None:
        invoice_trace = (
            f" Invoice audit: gstin_valid={invoice_audit.gstin_valid_format}, "
            f"math_checked={invoice_audit.math_checked}, "
            f"discrepancies={len(invoice_audit.discrepancies)}."
        )
    else:
        invoice_trace = ""

    if not verification.performed:
        grounding_trace = "4. Google Search grounding skipped (not requested or no external organization/URL claim to check)."
    else:
        grounding_trace = (
            f"4. Google Search grounding performed: status={verification.status}, "
            f"sources={len(verification.sources)}."
        )

    step2_trace = (
        f"2. Gemini ({settings.GEMINI_MODEL}) extracted structured evidence ({highlights_str}) with {len(evidence.evidence_spans)} verbatim span(s) [lang={lang}]."
        if status == "completed"
        else f"2. Gemini ({settings.GEMINI_MODEL}) extraction unavailable; used deterministic fallback extractor ({highlights_str}) [lang={lang}]."
    )
    decision_trace = [
        f"1. Input normalized: {input_description}.",
        step2_trace,
        f"3. Deterministic Python rules evaluated: triggered=[{triggered_str}].{invoice_trace}",
        grounding_trace,
        f"5. Final category derivation: {derivation_reason}",
    ]

    summary = evidence.input_summary
    if indicators and risk_category == "HIGH_RISK" and lang == "en":
        summary = (
            f"{evidence.input_summary} Flagged {len(indicators)} risk indicator(s), "
            f"led by {indicators[0].title}."
        )
    elif indicators and risk_category == "HIGH_RISK":
        summary = f"{evidence.input_summary} ({indicators[0].title})"

    return AnalysisResponse(
        analysis_id=str(uuid.uuid4()),
        status=status,
        language=lang,
        risk_category=risk_category,
        heuristic_level_label=heuristic_label,
        summary=summary,
        indicators=indicators,
        safe_signals=safe_signals,
        invoice_audit=invoice_audit,
        verification=verification,
        uncertainties=evidence.uncertainties,
        recommended_actions=recommended_actions,
        report_draft=report_draft,
        extracted_artifacts=extracted_artifacts,
        detected_language=detected_lang,
        transcript_excerpt=evidence.transcript_excerpt,
        agent_thinking=agent_thinking,
        decision_trace=decision_trace,
        disclaimer=disclaimer,
    )
