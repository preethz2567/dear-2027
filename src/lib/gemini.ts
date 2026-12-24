import { GoogleGenAI, ThinkingLevel, Type } from "@google/genai";

export const GEMINI_FLASH_MODEL = "gemini-3.8-flash";
export const GEMINI_FALLBACK_MODEL = "gemini-3.5-flash-lite";

const REQUEST_TIMEOUT_MS = 20000;
const FALLBACK_ERROR_MESSAGE =
  "We saved your note and schedule, but could not generate the preview letter right now.";

export type PreviewLetterResult =
  | { ok: true; subject: string; body: string }
  | { ok: false; error: string };

function getErrorStatus(err: unknown): number | undefined {
  if (typeof err === "object" && err !== null && "status" in err) {
    const status = (err as { status?: unknown }).status;
    if (typeof status === "number") {
      return status;
    }
  }
  return undefined;
}

function isTimeoutOrTransientError(err: unknown): boolean {
  const status = getErrorStatus(err);
  if (status === 503 || status === 429 || status === 504 || status === 408) {
    return true;
  }

  if (err instanceof Error) {
    const name = err.name.toLowerCase();
    const msg = err.message.toLowerCase();
    if (
      name === "aborterror" ||
      name === "timeouterror" ||
      msg.includes("timeout") ||
      msg.includes("timed out") ||
      msg.includes("aborted") ||
      msg.includes("deadline_exceeded")
    ) {
      return true;
    }
  }

  return false;
}

async function requestPreviewFromModel(
  ai: GoogleGenAI,
  model: string,
  prompt: string
): Promise<PreviewLetterResult> {
  const response = await ai.models.generateContent({
    model,
    contents: prompt,
    config: {
      abortSignal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
      thinkingConfig: {
        thinkingLevel: ThinkingLevel.LOW,
      },
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          subject: {
            type: Type.STRING,
            description: "Concise email subject line for the letter",
          },
          body: {
            type: Type.STRING,
            description:
              "Full formal letter text with date, salutation, body, and sign-off",
          },
        },
        required: ["subject", "body"],
      },
    },
  });

  const text = response.text?.trim();
  if (!text) {
    return { ok: false, error: FALLBACK_ERROR_MESSAGE };
  }

  const parsed = JSON.parse(text) as { subject?: unknown; body?: unknown };
  const subject =
    typeof parsed.subject === "string" ? parsed.subject.trim() : "";
  const body = typeof parsed.body === "string" ? parsed.body.trim() : "";

  if (!subject || !body) {
    return { ok: false, error: FALLBACK_ERROR_MESSAGE };
  }

  return { ok: true, subject, body };
}

export async function generatePreviewLetter(params: {
  name: string;
  note: string;
  sendDate: string;
}): Promise<PreviewLetterResult> {
  if (typeof window !== "undefined") {
    throw new Error("Gemini client must not be used in the browser.");
  }

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    console.error("Gemini preview generation failed: GEMINI_API_KEY is not set.");
    return {
      ok: false,
      error: "Preview generation is currently unavailable (missing API key).",
    };
  }

  const ai = new GoogleGenAI({
    apiKey,
    httpOptions: { timeout: REQUEST_TIMEOUT_MS },
  });

  const prompt = [
    `Write one preview letter from ${params.name}'s past self to their future self, dated ${params.sendDate}.`,
    "",
    "Requirements:",
    "- Use a formal letter layout: date at the top, a clear salutation, thoughtful paragraphs, and a warm sign-off.",
    "- Tone: warm, grounded, and motivating — never cheesy, melodramatic, or cliché.",
    "- Stay faithful to the user's rough note below. Do not invent facts, goals, or events that are not in the note.",
    "- Return JSON with `subject` (a concise email subject line) and `body` (the full formal letter text).",
    "",
    `Recipient name: ${params.name}`,
    `Rough note: ${params.note}`,
  ].join("\n");

  const primaryStartMs = Date.now();
  try {
    const result = await requestPreviewFromModel(
      ai,
      GEMINI_FLASH_MODEL,
      prompt
    );
    const elapsedMs = Date.now() - primaryStartMs;
    if (result.ok) {
      console.info(
        `Gemini preview generated (${GEMINI_FLASH_MODEL}) in ${elapsedMs}ms`
      );
      return result;
    }
    console.error(
      `Gemini preview generation failed (${GEMINI_FLASH_MODEL}, ${elapsedMs}ms): empty or incomplete response.`
    );
    return result;
  } catch (err) {
    const elapsedMs = Date.now() - primaryStartMs;
    const status = getErrorStatus(err);
    const message = err instanceof Error ? err.message : "Unknown error";
    console.error(
      `Gemini preview generation failed (${GEMINI_FLASH_MODEL}, ${elapsedMs}ms${status ? `, status ${status}` : ""}): ${message}`
    );

    if (!isTimeoutOrTransientError(err)) {
      return { ok: false, error: FALLBACK_ERROR_MESSAGE };
    }
  }

  const fallbackStartMs = Date.now();
  try {
    const fallbackResult = await requestPreviewFromModel(
      ai,
      GEMINI_FALLBACK_MODEL,
      prompt
    );
    const elapsedMs = Date.now() - fallbackStartMs;
    if (fallbackResult.ok) {
      console.info(
        `Gemini preview generated (${GEMINI_FALLBACK_MODEL}) in ${elapsedMs}ms`
      );
      return fallbackResult;
    }
    console.error(
      `Gemini preview generation failed (${GEMINI_FALLBACK_MODEL}, ${elapsedMs}ms): empty or incomplete response.`
    );
  } catch (err) {
    const elapsedMs = Date.now() - fallbackStartMs;
    const status = getErrorStatus(err);
    const message = err instanceof Error ? err.message : "Unknown error";
    console.error(
      `Gemini preview generation failed (${GEMINI_FALLBACK_MODEL}, ${elapsedMs}ms${status ? `, status ${status}` : ""}): ${message}`
    );
  }

  return { ok: false, error: FALLBACK_ERROR_MESSAGE };
}
