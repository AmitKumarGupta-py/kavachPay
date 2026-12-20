"""Strict Pydantic v2 schemas for API I/O and Gemini structured extraction."""

from typing import Literal, Optional
from pydantic import BaseModel, Field


class InvoiceExtractedData(BaseModel):
    """Structured invoice fields extracted from text, screenshot, or PDF."""

    is_invoice: bool = False
    vendor_name: Optional[str] = None
    gstin: Optional[str] = None
    line_item_totals: list[float] = Field(default_factory=list)
    stated_subtotal: Optional[float] = None
    stated_tax_amount: Optional[float] = None
    stated_tax_rate_percent: Optional[float] = None
    stated_grand_total: Optional[float] = None
    payment_method_requested: Optional[str] = None


class ExtractedEvidence(BaseModel):
    """Structured fraud-triage evidence extracted by Gemini."""

    input_summary: str
    claimed_organization: Optional[str] = None
    requested_action: Optional[str] = None
    urgency_or_threat_present: bool = False
    urgency_quotes: list[str] = Field(default_factory=list)
    asks_pin_to_receive_money: bool = False
    asks_otp_pin_password: bool = False
    asks_remote_screen_share: bool = False
    vishing_coercion_detected: bool = False
    fake_payment_screenshot_detected: bool = False
    bank_account_change_bec: bool = False
    transcript_excerpt: Optional[str] = None
    urls_found: list[str] = Field(default_factory=list)
    upi_ids_found: list[str] = Field(default_factory=list)
    phone_numbers_found: list[str] = Field(default_factory=list)
    ifsc_codes_found: list[str] = Field(default_factory=list)
    sms_sender_headers_found: list[str] = Field(default_factory=list)
    brand_impersonation_signals: list[str] = Field(default_factory=list)
    payment_beneficiary_mismatch: bool = False
    evidence_spans: list[str] = Field(default_factory=list)
    invoice_data: Optional[InvoiceExtractedData] = None
    uncertainties: list[str] = Field(default_factory=list)
    suggested_verification_query: Optional[str] = None


class TextAnalysisRequest(BaseModel):
    """Request payload for /api/v1/analyze/text."""

    content: str
    verification_requested: bool = False
    language: str = "en"
    simple_mode: bool = False


class TtsRequest(BaseModel):
    """Request payload for optional /api/v1/tts audio readout."""

    text: str
    language: str = "en"


class ExtractedArtifacts(BaseModel):
    """Merged deterministic & extracted artifacts for one-click copy/reporting."""

    urls: list[str] = Field(default_factory=list)
    upi_ids: list[str] = Field(default_factory=list)
    phone_numbers: list[str] = Field(default_factory=list)
    gstins: list[str] = Field(default_factory=list)
    ifsc_codes: list[str] = Field(default_factory=list)
    sms_headers: list[str] = Field(default_factory=list)


class RuleIndicator(BaseModel):
    """Deterministic fraud risk indicator produced by the Python rules engine."""

    code: str
    title: str
    severity: Literal["high", "medium", "low"]
    evidence: str
    explanation: str


class InvoiceAuditResult(BaseModel):
    """Deterministic GSTIN and arithmetic audit for invoices."""

    gstin_valid_format: Optional[bool] = None
    math_checked: bool = False
    discrepancies: list[str] = Field(default_factory=list)


class GroundedSource(BaseModel):
    """Verified external URL source returned by Google Search grounding chunks."""

    title: str
    url: str


class VerificationResult(BaseModel):
    """Controlled Google Search grounding verification outcome."""

    performed: bool
    status: Literal[
        "not_requested",
        "corroborated",
        "not_independently_confirmed",
        "unavailable",
    ]
    summary: Optional[str] = None
    sources: list[GroundedSource] = Field(default_factory=list)


class IncidentReportDraft(BaseModel):
    """Copyable cybercrime reporting summary for 1930 / cybercrime.gov.in."""

    helpline: str = "1930 / cybercrime.gov.in"
    subject: str
    body: str


class AnalysisResponse(BaseModel):
    """Final fraud-triage response returned by /api/v1/analyze/*."""

    analysis_id: str
    status: Literal["completed", "partial_fallback"]
    language: str = "en"
    risk_category: Literal["HIGH_RISK", "VERIFY_INDEPENDENTLY", "SAFE_LOOKING"]
    heuristic_level_label: str
    summary: str
    indicators: list[RuleIndicator] = Field(default_factory=list)
    safe_signals: list[str] = Field(default_factory=list)
    invoice_audit: Optional[InvoiceAuditResult] = None
    verification: VerificationResult
    uncertainties: list[str] = Field(default_factory=list)
    recommended_actions: list[str] = Field(default_factory=list)
    report_draft: Optional[IncidentReportDraft] = None
    extracted_artifacts: Optional[ExtractedArtifacts] = None
    detected_language: Optional[str] = None
    transcript_excerpt: Optional[str] = None
    agent_thinking: Optional[str] = None
    decision_trace: list[str] = Field(default_factory=list)
    disclaimer: str


class AssistantMessage(BaseModel):
    """Single chat turn for the voice-enabled Sahayak fraud & complaint guide."""

    role: Literal["user", "assistant"]
    content: str


class AssistantChatRequest(BaseModel):
    """Request payload for /api/v1/assistant/chat."""

    messages: list[AssistantMessage] = Field(default_factory=list)
    language: str = "en"
    simple_mode: bool = True
    stage: Literal["auto", "before", "after"] = "auto"
    case_context: Optional[str] = None


class AssistantAction(BaseModel):
    """Server-allowlisted safe action button shown beneath an assistant reply."""

    id: str
    label: str
    href: str
    kind: Literal["tel", "url", "internal"]


class AssistantModelOutput(BaseModel):
    """Strict structured output returned by Gemini for the Sahayak assistant."""

    reply: str
    stage_detected: Literal["before", "after", "general"] = "general"
    quick_replies: list[str] = Field(default_factory=list)
    include_action_ids: list[
        Literal[
            "call_1930",
            "cybercrime_portal",
            "bank_helplines",
            "digisaathi_14431",
            "chakshu_portal",
            "npci_upi",
            "rbi_ombudsman",
        ]
    ] = Field(default_factory=list)
    prepare_complaint_draft: bool = False
    complaint_subject: Optional[str] = None
    complaint_body: Optional[str] = None


class AssistantChatResponse(BaseModel):
    """Response payload returned by /api/v1/assistant/chat."""

    reply: str
    stage_detected: Literal["before", "after", "general"] = "general"
    quick_replies: list[str] = Field(default_factory=list)
    actions: list[AssistantAction] = Field(default_factory=list)
    complaint_draft: Optional[IncidentReportDraft] = None
    fallback_used: bool = False
    language: str = "en"
