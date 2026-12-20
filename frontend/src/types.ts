export type RiskCategory = "HIGH_RISK" | "VERIFY_INDEPENDENTLY" | "SAFE_LOOKING";

export type IndicatorSeverity = "high" | "medium" | "low";

export type VerificationStatus =
  | "not_requested"
  | "corroborated"
  | "not_independently_confirmed"
  | "unavailable";

export interface RuleIndicator {
  code: string;
  title: string;
  severity: IndicatorSeverity;
  evidence: string;
  explanation: string;
}

export interface InvoiceAuditResult {
  gstin_valid_format: boolean | null;
  math_checked: boolean;
  discrepancies: string[];
}

export interface GroundedSource {
  title: string;
  url: string;
}

export interface VerificationResult {
  performed: boolean;
  status: VerificationStatus;
  summary: string | null;
  sources: GroundedSource[];
}

export interface IncidentReportDraft {
  helpline: string;
  subject: string;
  body: string;
}

export interface ExtractedArtifacts {
  urls: string[];
  upi_ids: string[];
  phone_numbers: string[];
  gstins: string[];
  ifsc_codes: string[];
  sms_headers: string[];
}

export interface AnalysisResponse {
  analysis_id: string;
  status: "completed" | "partial_fallback";
  language?: string;
  detected_language?: string | null;
  risk_category: RiskCategory;
  heuristic_level_label: string;
  summary: string;
  indicators: RuleIndicator[];
  safe_signals: string[];
  invoice_audit: InvoiceAuditResult | null;
  verification: VerificationResult;
  uncertainties: string[];
  recommended_actions: string[];
  report_draft: IncidentReportDraft | null;
  extracted_artifacts?: ExtractedArtifacts | null;
  transcript_excerpt?: string | null;
  agent_thinking: string | null;
  decision_trace: string[];
  disclaimer: string;
}

export interface SampleScenario {
  id: string;
  label: string;
  badge: string;
  verificationRecommended: boolean;
  content: string;
  localizedContent?: Partial<Record<string, string>>;
}

export type AssistantStage = "auto" | "before" | "after";

export interface AssistantMessage {
  role: "user" | "assistant";
  content: string;
}

export interface AssistantAction {
  id: string;
  label: string;
  href: string;
  kind: "tel" | "url" | "internal";
}

export interface AssistantChatResponse {
  reply: string;
  stage_detected: "before" | "after" | "general";
  quick_replies: string[];
  actions: AssistantAction[];
  complaint_draft: IncidentReportDraft | null;
  fallback_used: boolean;
  language: string;
}
