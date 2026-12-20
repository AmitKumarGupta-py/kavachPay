import type {
  AnalysisResponse,
  AssistantChatResponse,
  AssistantMessage,
  AssistantStage,
} from "./types";

export class HttpApiError extends Error {
  readonly status: number;

  constructor(status: number, message: string) {
    super(message);
    this.name = "HttpApiError";
    this.status = status;
  }
}

export interface StreamCallbacks {
  onStatus?: (stage: string, message: string) => void;
  onThinkingDelta?: (delta: string) => void;
  signal?: AbortSignal;
}

async function parseErrorMessage(response: Response): Promise<string> {
  try {
    const data = (await response.json()) as { detail?: string };
    if (typeof data.detail === "string" && data.detail.trim()) {
      return data.detail;
    }
  } catch {
    // Ignore non-JSON error body
  }
  return `Request failed with status ${response.status}.`;
}

async function consumeSseResponse(
  response: Response,
  callbacks: StreamCallbacks
): Promise<AnalysisResponse> {
  if (!response.ok) {
    throw new HttpApiError(response.status, await parseErrorMessage(response));
  }
  if (!response.body) {
    throw new Error("Streaming response body is unavailable.");
  }

  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";
  let finalResult: AnalysisResponse | null = null;

  const processBlock = (rawBlock: string) => {
    const lines = rawBlock.split("\n");
    let eventName = "message";
    const dataLines: string[] = [];

    for (const line of lines) {
      if (line.startsWith("event:")) {
        eventName = line.slice(6).trim();
      } else if (line.startsWith("data:")) {
        dataLines.push(line.slice(5).trimStart());
      }
    }
    if (dataLines.length === 0) return;

    const payload = JSON.parse(dataLines.join("\n")) as Record<string, unknown>;

    if (eventName === "status" && typeof payload.message === "string") {
      const stage = typeof payload.stage === "string" ? payload.stage : "working";
      callbacks.onStatus?.(stage, payload.message);
    } else if (eventName === "thinking" && typeof payload.delta === "string") {
      callbacks.onThinkingDelta?.(payload.delta);
    } else if (eventName === "result") {
      finalResult = payload as unknown as AnalysisResponse;
    } else if (eventName === "error") {
      const detail =
        typeof payload.detail === "string" && payload.detail.trim()
          ? payload.detail
          : "AI analysis stream failed.";
      throw new HttpApiError(502, detail);
    }
  };

  while (true) {
    const { value, done } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true }).replace(/\r\n/g, "\n");

    let sepIdx = buffer.indexOf("\n\n");
    while (sepIdx !== -1) {
      const block = buffer.slice(0, sepIdx).trim();
      buffer = buffer.slice(sepIdx + 2);
      if (block) {
        processBlock(block);
      }
      sepIdx = buffer.indexOf("\n\n");
    }
  }

  const trailing = buffer.trim();
  if (trailing) {
    processBlock(trailing);
  }

  if (!finalResult) {
    throw new Error("Stream ended before returning an analysis result.");
  }
  return finalResult;
}

export async function analyzeText(
  content: string,
  verificationRequested: boolean,
  signal?: AbortSignal,
  language: string = "en",
  simpleMode: boolean = false
): Promise<AnalysisResponse> {
  const response = await fetch("/api/v1/analyze/text", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      content,
      verification_requested: verificationRequested,
      language,
      simple_mode: simpleMode,
    }),
    signal,
  });

  if (!response.ok) {
    throw new HttpApiError(response.status, await parseErrorMessage(response));
  }
  return (await response.json()) as AnalysisResponse;
}

export async function analyzeTextStream(
  content: string,
  verificationRequested: boolean,
  callbacks: StreamCallbacks,
  language: string = "en",
  simpleMode: boolean = false
): Promise<AnalysisResponse> {
  const response = await fetch("/api/v1/analyze/text/stream", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      content,
      verification_requested: verificationRequested,
      language,
      simple_mode: simpleMode,
    }),
    signal: callbacks.signal,
  });
  return consumeSseResponse(response, callbacks);
}

export async function analyzeFile(
  file: File,
  verificationRequested: boolean,
  context: string = "",
  signal?: AbortSignal,
  language: string = "en",
  simpleMode: boolean = false
): Promise<AnalysisResponse> {
  const formData = new FormData();
  formData.append("file", file);
  formData.append("verification_requested", String(verificationRequested));
  formData.append("context", context);
  formData.append("language", language);
  formData.append("simple_mode", String(simpleMode));

  const response = await fetch("/api/v1/analyze/file", {
    method: "POST",
    body: formData,
    signal,
  });

  if (!response.ok) {
    throw new HttpApiError(response.status, await parseErrorMessage(response));
  }
  return (await response.json()) as AnalysisResponse;
}

export async function analyzeFileStream(
  file: File,
  verificationRequested: boolean,
  context: string,
  callbacks: StreamCallbacks,
  language: string = "en",
  simpleMode: boolean = false
): Promise<AnalysisResponse> {
  const formData = new FormData();
  formData.append("file", file);
  formData.append("verification_requested", String(verificationRequested));
  formData.append("context", context);
  formData.append("language", language);
  formData.append("simple_mode", String(simpleMode));

  const response = await fetch("/api/v1/analyze/file/stream", {
    method: "POST",
    body: formData,
    signal: callbacks.signal,
  });
  return consumeSseResponse(response, callbacks);
}

export async function synthesizeSpeechTts(
  text: string,
  language: string = "en",
  signal?: AbortSignal
): Promise<Blob> {
  const response = await fetch("/api/v1/tts", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ text, language }),
    signal,
  });
  if (!response.ok) {
    throw new HttpApiError(response.status, await parseErrorMessage(response));
  }
  return await response.blob();
}

export async function sendAssistantChat(params: {
  messages: AssistantMessage[];
  language: string;
  simpleMode: boolean;
  stage: AssistantStage;
  caseContext?: string | null;
  signal?: AbortSignal;
}): Promise<AssistantChatResponse> {
  const response = await fetch("/api/v1/assistant/chat", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      messages: params.messages,
      language: params.language,
      simple_mode: params.simpleMode,
      stage: params.stage,
      case_context: params.caseContext ?? null,
    }),
    signal: params.signal,
  });
  if (!response.ok) {
    throw new HttpApiError(response.status, await parseErrorMessage(response));
  }
  return (await response.json()) as AssistantChatResponse;
}
