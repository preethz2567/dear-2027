import { GoogleGenAI, ThinkingLevel, Type } from "@google/genai";
import { MASCOT_NAME } from "./constants";
import { buildSupportMessage, detectSeriousDistress } from "./distress";

export const GEMINI_FLASH_MODEL = "gemini-3.8-flash";
export const GEMINI_FALLBACK_MODEL = "gemini-3.5-flash-lite";

const REQUEST_TIMEOUT_MS = 25000;
const INTRO_PRIMARY_TIMEOUT_MS = 8000;
const BATCH_REQUEST_TIMEOUT_MS = 35000;
const BATCH_TOTAL_BUDGET_MS = 90000;
const BATCH_PRIMARY_RETRIES = 2; // 3 total attempts on gemini-3.8-flash
const BATCH_RETRY_DELAY_MS = 1000;
const FALLBACK_ERROR_MESSAGE =
  "We saved your note and schedule, but could not generate the preview letter right now.";

export type PreviewLetterResult =
  | { ok: true; subject: string; body: string }
  | { ok: false; error: string };

export interface GeneratedLetterItem {
  sendDate: string;
  subject: string;
  body: string;
}

export type BatchLettersResult =
  | {
      ok: true;
      distress: boolean;
      letters: GeneratedLetterItem[];
      model?: string;
    }
  | { ok: false; error: string };

export interface PreviousLetterContext {
  sendDate: string;
  subject: string;
  body: string;
}

export type BackupLanguage =
  | "english"
  | "tamil"
  | "tanglish"
  | "hindi"
  | "hinglish";

const TANGLISH_HINT =
  /\b(da|di|machan|macha|nanba|romba|konjam|epdi|iruk(k)?a|pannu|panna|sollu|thaan|illa|nalla|inga|anga|naan|neenga)\b/i;
const HINGLISH_HINT =
  /\b(yaar|bhai|kaise|kya|mein|tum|aap|bahut|thoda|karna|karo|nahi|haan|accha|zindagi|khud|mera|meri|hum)\b/i;

export function detectBackupLanguage(note: string): BackupLanguage {
  if (/[\u0B80-\u0BFF]/.test(note)) return "tamil";
  if (/[\u0900-\u097F]/.test(note)) return "hindi";
  if (TANGLISH_HINT.test(note)) return "tanglish";
  if (HINGLISH_HINT.test(note)) return "hinglish";
  return "english";
}

const LEADING_DATE_LINE =
  /^(\d{4}-\d{2}-\d{2}|\d{1,2}[./-]\d{1,2}[./-]\d{2,4}|[A-Za-z]+\s+\d{1,2},?\s+\d{4}|\d{1,2}\s+[A-Za-z]+\s+\d{4})\.?$/;

export function stripLeadingDateLine(body: string): string {
  const lines = body.split(/\r?\n/);
  while (lines.length > 0 && lines[0].trim() === "") {
    lines.shift();
  }
  if (lines.length > 0 && LEADING_DATE_LINE.test(lines[0].trim())) {
    lines.shift();
    while (lines.length > 0 && lines[0].trim() === "") {
      lines.shift();
    }
  }
  return lines.join("\n");
}

export function normalizeLetterBody(body: string): string {
  const lines = stripLeadingDateLine(body)
    .split(/\r?\n/)
    .map((line) => line.trimEnd());

  const nonEmptyIndices: number[] = [];
  for (let i = 0; i < lines.length; i += 1) {
    if (lines[i].trim().length > 0) {
      nonEmptyIndices.push(i);
    }
  }

  if (nonEmptyIndices.length >= 2) {
    const lastIdx = nonEmptyIndices[nonEmptyIndices.length - 1];
    const prevIdx = nonEmptyIndices[nonEmptyIndices.length - 2];
    const lastLine = lines[lastIdx].trim().toLowerCase();
    const prevLine = lines[prevIdx].trim().toLowerCase();

    const signOffHint =
      /^(with love|warmly|take care|yours|with care|அன்புடன்|प्यार के साथ)/i;
    if (signOffHint.test(lastLine) && signOffHint.test(prevLine)) {
      lines.splice(prevIdx, lastIdx - prevIdx);
    }
  }

  return lines.join("\n").trim();
}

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

interface StructuredLetterFields {
  greeting?: unknown;
  opening?: unknown;
  advice?: unknown;
  quote?: unknown;
  reassurance?: unknown;
  signOff?: unknown;
  body?: unknown;
}

const LETTER_PART_PROPERTIES = {
  subject: { type: Type.STRING },
  greeting: {
    type: Type.STRING,
    description: "Short greeting to the writer, e.g. 'Hey Preethi,'",
  },
  opening: {
    type: Type.STRING,
    description:
      "2 sentences about something true in life at this point in the year (for example how January brings pressure to fix everything at once, or May gets loud with peer progress), spoken to them. Never mention weather or seasons.",
  },
  advice: {
    type: Type.STRING,
    description:
      "3 or 4 sentences of one honest piece of advice on this letter's theme, with an everyday example.",
  },
  quote: {
    type: Type.STRING,
    description:
      "One original line of your own (no quotes from real people, songs, or films).",
  },
  reassurance: {
    type: Type.STRING,
    description: "2 or 3 sentences that reaffirm them.",
  },
  signOff: {
    type: Type.STRING,
    description:
      "Short sign-off as yourself (e.g. 'From you,\\nName' or 'With love,\\nName'), never 'Your brother'.",
  },
};

function formatQuotedLine(raw: string): string {
  const trimmed = raw.trim().replace(/^["'“”‘’]+|["'“”‘’]+$/g, "").trim();
  return trimmed ? `"${trimmed}"` : "";
}

export function assembleStructuredLetter(
  fields: StructuredLetterFields,
  fallbackName: string
): string {
  const opening = typeof fields.opening === "string" ? fields.opening.trim() : "";
  const advice = typeof fields.advice === "string" ? fields.advice.trim() : "";
  const quoteRaw = typeof fields.quote === "string" ? fields.quote.trim() : "";
  const reassurance =
    typeof fields.reassurance === "string" ? fields.reassurance.trim() : "";

  if (opening && advice && quoteRaw && reassurance) {
    const greeting =
      typeof fields.greeting === "string" && fields.greeting.trim()
        ? fields.greeting.trim()
        : `Hey ${fallbackName},`;
    const signOff =
      typeof fields.signOff === "string" && fields.signOff.trim()
        ? fields.signOff.trim()
        : `From you,\n${fallbackName}`;
    const quotedLine = formatQuotedLine(quoteRaw);

    return normalizeLetterBody(
      [greeting, opening, advice, quotedLine, reassurance, signOff]
        .filter(Boolean)
        .join("\n\n")
    );
  }

  return typeof fields.body === "string" ? normalizeLetterBody(fields.body) : "";
}

async function requestSingleLetter(
  ai: GoogleGenAI,
  model: string,
  prompt: string,
  name: string,
  timeoutMs: number = REQUEST_TIMEOUT_MS
): Promise<PreviewLetterResult> {
  const response = await ai.models.generateContent({
    model,
    contents: prompt,
    config: {
      abortSignal: AbortSignal.timeout(timeoutMs),
      thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          distress: { type: Type.BOOLEAN },
          ...LETTER_PART_PROPERTIES,
        },
        required: [
          "distress",
          "subject",
          "greeting",
          "opening",
          "advice",
          "quote",
          "reassurance",
          "signOff",
        ],
      },
    },
  });

  const text = response.text?.trim();
  if (!text) return { ok: false, error: FALLBACK_ERROR_MESSAGE };

  const parsed = JSON.parse(text) as StructuredLetterFields & {
    distress?: unknown;
    subject?: unknown;
  };

  if (parsed.distress === true) {
    const support = buildSupportMessage(name);
    return { ok: true, subject: support.subject, body: support.body };
  }

  const subject =
    typeof parsed.subject === "string" ? parsed.subject.trim() : "";
  const body = assembleStructuredLetter(parsed, name);

  if (!subject || !body) return { ok: false, error: FALLBACK_ERROR_MESSAGE };
  return { ok: true, subject, body };
}

async function requestBatchLetters(
  ai: GoogleGenAI,
  model: string,
  prompt: string,
  name: string,
  sendDates: string[],
  timeoutMs: number
): Promise<BatchLettersResult> {
  const response = await ai.models.generateContent({
    model,
    contents: prompt,
    config: {
      abortSignal: AbortSignal.timeout(timeoutMs),
      thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          distress: { type: Type.BOOLEAN },
          letters: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                sendDate: { type: Type.STRING },
                ...LETTER_PART_PROPERTIES,
              },
              required: [
                "sendDate",
                "subject",
                "greeting",
                "opening",
                "advice",
                "quote",
                "reassurance",
                "signOff",
              ],
            },
          },
        },
        required: ["distress", "letters"],
      },
    },
  });

  const text = response.text?.trim();
  if (!text) return { ok: false, error: FALLBACK_ERROR_MESSAGE };

  const parsed = JSON.parse(text) as {
    distress?: unknown;
    letters?: Array<
      StructuredLetterFields & { sendDate?: unknown; subject?: unknown }
    >;
  };

  if (parsed.distress === true) {
    const support = buildSupportMessage(name);
    return {
      ok: true,
      distress: true,
      letters: sendDates.map((sendDate) => ({
        sendDate,
        subject: support.subject,
        body: support.body,
      })),
    };
  }

  const rawLetters = Array.isArray(parsed.letters) ? parsed.letters : [];
  if (rawLetters.length === 0) {
    return { ok: false, error: FALLBACK_ERROR_MESSAGE };
  }

  const mapped: GeneratedLetterItem[] = [];
  for (let i = 0; i < sendDates.length; i += 1) {
    const item = rawLetters[i];
    if (!item) continue;
    const subject =
      typeof item.subject === "string" ? item.subject.trim() : "";
    const body = assembleStructuredLetter(item, name);
    if (subject && body) {
      mapped.push({ sendDate: sendDates[i], subject, body });
    }
  }

  if (mapped.length === 0) {
    return { ok: false, error: FALLBACK_ERROR_MESSAGE };
  }

  return { ok: true, distress: false, letters: mapped, model };
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

const DISALLOWED_LETTER_PATTERNS: Array<{ label: string; regex: RegExp }> = [
  { label: "invented memory (remember when)", regex: /\bremember when\b/i },
  { label: "invented memory (I remember)", regex: /\bi remember\b/i },
  { label: "invented habit (like you usually do)", regex: /\blike you usually do\b/i },
  { label: "invented outcome (you survived)", regex: /\byou survived\b/i },
  { label: "signed as Your brother", regex: /\byour brother\b/i },
  {
    label: "disallowed AI word (you mentioned / journey / data / timeline)",
    regex: /\b(?:you mentioned|journey|data|timeline)\b/i,
  },
  {
    label: "insult or threat",
    regex: /\b(?:thappad|slap you|kuch nahi hone wala|nothing will come of you)\b/i,
  },
];

export function findDisallowedLetterPattern(body: string): string | null {
  for (const entry of DISALLOWED_LETTER_PATTERNS) {
    if (entry.regex.test(body)) {
      return entry.label;
    }
  }
  return null;
}

function findLetterQualityIssue(body: string): string | null {
  return findDisallowedLetterPattern(body);
}

function buildRetryCorrectionNote(issue: string): string {
  return `IMPORTANT: Your previous draft used a disallowed word or phrase ("${issue}"). Rewrite cleanly without it.`;
}

function buildVoiceAndStyleRules(name: string): string[] {
  return [
    `Write as ${name} to yourself in the same language as "Your note" below. Speak directly as "I" to "you" in plain everyday words.`,
    `Match the warmth and shape of this example, but copy NONE of its words: "Hey, Something you try this year may not work out. I won't pretend that doesn't hurt. Let it hurt for a while. Then look at it carefully. A rejection tells you one door stayed shut on one day. It doesn't tell you what you're worth. 'A fall is a moment. Staying down is a choice.' When you're ready, take what it taught you and leave the shame behind."`,
    "No jokes, no teasing, no hype, and no therapy-speak (never 'take a deep breath' or 'be gentle with yourself'). Never say 'you mentioned', 'journey', 'data', or 'timeline'. No em dashes.",
    `Fill each structured field cleanly: greeting, opening (2 sentences about something true in life at this point in the year, never weather or seasons), advice (3 or 4 sentences of one honest piece of advice with an everyday example), quote (one original line, no quotes from real people/songs/films), reassurance (2 or 3 sentences that reaffirm them), and signOff (e.g. "From you,\\n${name}" or "With love,\\n${name}", NEVER "Your brother").`,
    "Use \"Your note\" only as background, not a checklist. Never invent facts, past events, or outcomes; for anything that may have happened since the note, ask or say 'if'.",
  ];
}

export async function generateAllLetters(params: {
  name: string;
  note: string;
  sendDates: string[];
  totalBudgetMs?: number;
}): Promise<BatchLettersResult> {
  if (typeof window !== "undefined") {
    throw new Error("Gemini client must not be used in the browser.");
  }

  if (params.sendDates.length === 0) {
    return { ok: true, distress: false, letters: [] };
  }

  if (detectSeriousDistress(params.note)) {
    const support = buildSupportMessage(params.name);
    return {
      ok: true,
      distress: true,
      letters: params.sendDates.map((sendDate) => ({
        sendDate,
        subject: support.subject,
        body: support.body,
      })),
    };
  }

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    console.error("Gemini batch generation failed: GEMINI_API_KEY is not set.");
    return { ok: false, error: FALLBACK_ERROR_MESSAGE };
  }

  const ai = new GoogleGenAI({
    apiKey,
    httpOptions: { timeout: BATCH_REQUEST_TIMEOUT_MS },
  });

  const prompt = [
    ...buildVoiceAndStyleRules(params.name),
    "",
    `Task: Write ${params.sendDates.length} letters to ${params.name} through 2027 on these dates: ${params.sendDates.join(", ")}.`,
    "Safety check first: if the note shows serious distress, self-harm, or not wanting to live (in any language), set `distress` to true and `letters` to [].",
    "Give each letter a different life theme (patience, comparison, failure, rest, family, courage, gratitude, consistency, and so on). Mention a specific detail from \"Your note\" in only a few letters, and never the same detail twice. Vary subjects and openings. Proofread before returning.",
    "",
    `Your note: ${params.note}`,
  ].join("\n");

  const batchStartedAt = Date.now();
  const totalBudgetMs = params.totalBudgetMs ?? BATCH_TOTAL_BUDGET_MS;
  let shouldFallback = false;

  // Retry gemini-3.8-flash a few times within the Vercel time budget before falling back
  for (let attempt = 0; attempt <= BATCH_PRIMARY_RETRIES; attempt += 1) {
    const elapsedTotal = Date.now() - batchStartedAt;
    const remainingBudget = totalBudgetMs - elapsedTotal;
    if (remainingBudget < 10_000) {
      shouldFallback = true;
      break;
    }

    const attemptTimeout = Math.min(BATCH_REQUEST_TIMEOUT_MS, remainingBudget);
    const startMs = Date.now();
    try {
      let result = await requestBatchLetters(
        ai,
        GEMINI_FLASH_MODEL,
        prompt,
        params.name,
        params.sendDates,
        attemptTimeout
      );
      if (result.ok && !result.distress) {
        const issue = result.letters
          .map((l) => findLetterQualityIssue(l.body))
          .find((m): m is string => m !== null);
        if (issue) {
          console.warn(
            `Gemini batch failed quality check ("${issue}"), retrying once.`
          );
          const retryPrompt = `${prompt}\n\n${buildRetryCorrectionNote(issue)}`;
          const retryResult = await requestBatchLetters(
            ai,
            GEMINI_FLASH_MODEL,
            retryPrompt,
            params.name,
            params.sendDates,
            attemptTimeout
          );
          if (retryResult.ok) {
            result = retryResult;
          }
        }
      }
      const elapsedMs = Date.now() - startMs;
      if (result.ok) {
        console.info(
          `Gemini batch generated ${result.letters.length} letters (${GEMINI_FLASH_MODEL}, attempt ${attempt + 1}) in ${elapsedMs}ms`
        );
        return result;
      }
      console.error(
        `Gemini batch generation failed (${GEMINI_FLASH_MODEL}, attempt ${attempt + 1}, ${elapsedMs}ms): empty or incomplete response.`
      );
      return result;
    } catch (err) {
      const elapsedMs = Date.now() - startMs;
      const status = getErrorStatus(err);
      const message = err instanceof Error ? err.message : "Unknown error";
      console.error(
        `Gemini batch generation failed (${GEMINI_FLASH_MODEL}, attempt ${attempt + 1}, ${elapsedMs}ms${status ? `, status ${status}` : ""}): ${message}`
      );

      if (!isTimeoutOrTransientError(err)) {
        return { ok: false, error: FALLBACK_ERROR_MESSAGE };
      }

      if (attempt < BATCH_PRIMARY_RETRIES) {
        await sleep(BATCH_RETRY_DELAY_MS);
      } else {
        shouldFallback = true;
      }
    }
  }

  if (shouldFallback) {
    const remainingBudget = BATCH_TOTAL_BUDGET_MS - (Date.now() - batchStartedAt);
    const fallbackTimeout = Math.max(10_000, Math.min(BATCH_REQUEST_TIMEOUT_MS, remainingBudget));
    const startMs = Date.now();
    try {
      let fallbackResult = await requestBatchLetters(
        ai,
        GEMINI_FALLBACK_MODEL,
        prompt,
        params.name,
        params.sendDates,
        fallbackTimeout
      );
      if (fallbackResult.ok && !fallbackResult.distress) {
        const issue = fallbackResult.letters
          .map((l) => findLetterQualityIssue(l.body))
          .find((m): m is string => m !== null);
        if (issue) {
          console.warn(
            `Gemini fallback batch failed quality check ("${issue}"), retrying once.`
          );
          const retryPrompt = `${prompt}\n\n${buildRetryCorrectionNote(issue)}`;
          const retryResult = await requestBatchLetters(
            ai,
            GEMINI_FALLBACK_MODEL,
            retryPrompt,
            params.name,
            params.sendDates,
            fallbackTimeout
          );
          if (retryResult.ok) {
            fallbackResult = retryResult;
          }
        }
      }
      const elapsedMs = Date.now() - startMs;
      if (fallbackResult.ok) {
        console.info(
          `Gemini batch generated ${fallbackResult.letters.length} letters (${GEMINI_FALLBACK_MODEL}) in ${elapsedMs}ms`
        );
        return fallbackResult;
      }
      console.error(
        `Gemini batch generation failed (${GEMINI_FALLBACK_MODEL}, ${elapsedMs}ms): empty or incomplete response.`
      );
      return fallbackResult;
    } catch (err) {
      const elapsedMs = Date.now() - startMs;
      const status = getErrorStatus(err);
      const message = err instanceof Error ? err.message : "Unknown error";
      console.error(
        `Gemini batch generation failed (${GEMINI_FALLBACK_MODEL}, ${elapsedMs}ms${status ? `, status ${status}` : ""}): ${message}`
      );
    }
  }

  return { ok: false, error: FALLBACK_ERROR_MESSAGE };
}

export async function generateIntroPreviewLetter(params: {
  name: string;
  note: string;
}): Promise<PreviewLetterResult> {
  if (typeof window !== "undefined") {
    throw new Error("Gemini client must not be used in the browser.");
  }

  if (detectSeriousDistress(params.note)) {
    const support = buildSupportMessage(params.name);
    return { ok: true, subject: support.subject, body: support.body };
  }

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    console.error("Gemini intro preview failed: GEMINI_API_KEY is not set.");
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
    ...buildVoiceAndStyleRules(params.name),
    "",
    `Task: Write a warm, motivating kickoff introductory letter to ${params.name} right after they sealed their 2027 note: gear up, we are locking in for the year ahead together (with ${MASCOT_NAME} carrying their letters through 2027).`,
    "Do NOT mention January or pretend 2027 has already started.",
    "Safety check first: if the note shows serious distress, self-harm, or not wanting to live (in any language), set `distress` to true and leave the letter fields empty.",
    "Use their note as background so it feels personal, without copying sentences verbatim. Proofread before returning.",
    `Your note: ${params.note}`,
  ].join("\n");

  const attempts: Array<{ model: string; timeoutMs: number }> = [
    { model: GEMINI_FLASH_MODEL, timeoutMs: INTRO_PRIMARY_TIMEOUT_MS },
    { model: GEMINI_FALLBACK_MODEL, timeoutMs: REQUEST_TIMEOUT_MS },
    { model: GEMINI_FALLBACK_MODEL, timeoutMs: REQUEST_TIMEOUT_MS },
  ];

  for (let i = 0; i < attempts.length; i += 1) {
    const { model, timeoutMs: modelTimeoutMs } = attempts[i];
    const startMs = Date.now();
    try {
      let result = await requestSingleLetter(
        ai,
        model,
        prompt,
        params.name,
        modelTimeoutMs
      );
      if (result.ok) {
        const issue = findLetterQualityIssue(result.body);
        if (issue) {
          console.warn(
            `Gemini intro preview (${model}) failed quality check ("${issue}"), retrying once.`
          );
          const retryPrompt = `${prompt}\n\n${buildRetryCorrectionNote(issue)}`;
          const retryResult = await requestSingleLetter(
            ai,
            model,
            retryPrompt,
            params.name,
            modelTimeoutMs
          );
          if (retryResult.ok) {
            result = retryResult;
          }
        }
      }
      const elapsedMs = Date.now() - startMs;
      if (result.ok) {
        console.info(`Gemini intro preview generated (${model}) in ${elapsedMs}ms`);
        return result;
      }
      console.error(
        `Gemini intro preview failed (${model}, ${elapsedMs}ms): empty or incomplete response.`
      );
    } catch (err) {
      const elapsedMs = Date.now() - startMs;
      const status = getErrorStatus(err);
      const message = err instanceof Error ? err.message : "Unknown error";
      console.error(
        `Gemini intro preview failed (${model}, ${elapsedMs}ms${status ? `, status ${status}` : ""}): ${message}`
      );
      if (!isTimeoutOrTransientError(err) && model === GEMINI_FALLBACK_MODEL) {
        return { ok: false, error: FALLBACK_ERROR_MESSAGE };
      }
    }

    if (i < attempts.length - 1 && model === GEMINI_FALLBACK_MODEL) {
      await sleep(BATCH_RETRY_DELAY_MS);
    }
  }

  return { ok: false, error: FALLBACK_ERROR_MESSAGE };
}

export async function generatePreviewLetter(params: {
  name: string;
  note: string;
  sendDate: string;
  letterNumber?: number;
  totalLetters?: number;
  previousLetters?: PreviousLetterContext[];
}): Promise<PreviewLetterResult> {
  if (typeof window !== "undefined") {
    throw new Error("Gemini client must not be used in the browser.");
  }

  if (detectSeriousDistress(params.note)) {
    const support = buildSupportMessage(params.name);
    return { ok: true, subject: support.subject, body: support.body };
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

  const letterNumber = params.letterNumber ?? 1;
  const totalLetters = params.totalLetters ?? 1;
  const previous = params.previousLetters ?? [];
  const previousSubjects =
    previous.length > 0
      ? `Avoid repeating earlier subjects/openings (${previous.map((p) => p.subject).join("; ")}).`
      : null;

  const prompt = [
    ...buildVoiceAndStyleRules(params.name),
    "",
    `Task: Write letter ${letterNumber} of ${totalLetters} to yourself for ${params.sendDate}.`,
    "Safety check first: if the note shows serious distress, self-harm, or not wanting to live (in any language), set `distress` to true and leave `subject` and `body` empty.",
    "Move the year forward without inventing results or copying sentences verbatim from your note.",
    previousSubjects,
    "Proofread spelling before returning.",
    `Your note: ${params.note}`,
  ]
    .filter((line): line is string => line !== null)
    .join("\n");

  for (const model of [GEMINI_FLASH_MODEL, GEMINI_FALLBACK_MODEL]) {
    const startMs = Date.now();
    try {
      let result = await requestSingleLetter(ai, model, prompt, params.name);
      if (result.ok) {
        const issue = findLetterQualityIssue(result.body);
        if (issue) {
          console.warn(
            `Gemini preview (${model}) failed quality check ("${issue}"), retrying once.`
          );
          const retryPrompt = `${prompt}\n\n${buildRetryCorrectionNote(issue)}`;
          const retryResult = await requestSingleLetter(
            ai,
            model,
            retryPrompt,
            params.name
          );
          if (retryResult.ok) {
            result = retryResult;
          }
        }
      }
      const elapsedMs = Date.now() - startMs;
      if (result.ok) {
        console.info(`Gemini preview generated (${model}) in ${elapsedMs}ms`);
        return result;
      }
      console.error(
        `Gemini preview generation failed (${model}, ${elapsedMs}ms): empty or incomplete response.`
      );
      return result;
    } catch (err) {
      const elapsedMs = Date.now() - startMs;
      const status = getErrorStatus(err);
      const message = err instanceof Error ? err.message : "Unknown error";
      console.error(
        `Gemini preview generation failed (${model}, ${elapsedMs}ms${status ? `, status ${status}` : ""}): ${message}`
      );
      if (!isTimeoutOrTransientError(err)) {
        return { ok: false, error: FALLBACK_ERROR_MESSAGE };
      }
    }
  }

  return { ok: false, error: FALLBACK_ERROR_MESSAGE };
}

export function buildBackupLetter(params: {
  name: string;
  note?: string;
}): { subject: string; body: string } {
  const lang = params.note ? detectBackupLanguage(params.note) : "english";

  if (lang === "tanglish") {
    return {
      subject: "Un past self kitta irundhu oru chinna note",
      body: [
        `Hey ${params.name},`,
        "",
        "Indha naal eppadi irundhaalum paravala, nee idhuvarai vandha vazhi romba mukkiyam. Sila naal slow-a irundhaalum tension aagadha, un mela nambikkai vai.",
        "",
        "Konjam moochu vittu, unakku pidicha maari munnaadi po.",
        "",
        `Anbudan,\n${params.name}`,
      ].join("\n"),
    };
  }

  if (lang === "hinglish") {
    return {
      subject: "Tumhare past self ki taraf se ek chhota note",
      body: [
        `Hey ${params.name},`,
        "",
        "Aaj ka din jaisa bhi ho, tumne jitna safar tay kiya hai woh bahut mayne rakhta hai. Agar kabhi thoda slow lage toh bhi tension mat lena.",
        "",
        "Apna khayal rakhna aur aaram se aage badhte rehna.",
        "",
        `Pyaar se,\n${params.name}`,
      ].join("\n"),
    };
  }

  if (lang === "tamil") {
    return {
      subject: "உன் கடந்த காலத்திலிருந்து ஒரு அன்பான கடிதம்",
      body: [
        `அன்புள்ள ${params.name},`,
        "",
        "இன்று எப்படி இருந்தாலும், நீ இதுவரை வந்த தூரம் மிகவும் மதிப்பானது. சில நாட்கள் மெதுவாக இருந்தாலும் கவலைப்படாதே.",
        "",
        "உன் மீது நம்பிக்கை வைத்து அன்புடன் முன்னேறு.",
        "",
        `அன்புடன்,\n${params.name}`,
      ].join("\n"),
    };
  }

  if (lang === "hindi") {
    return {
      subject: "तुम्हारे बीते कल से एक प्यारा सा पत्र",
      body: [
        `प्रिय ${params.name},`,
        "",
        "आज का दिन जैसा भी हो, तुमने अब तक जो सफ़र तय किया है वह बहुत मायने रखता है। कभी धीमा लगे तो भी चिंता मत करना।",
        "",
        "खुद पर भरोसा रखना और अपना ख्याल रखना।",
        "",
        `प्यार के साथ,\n${params.name}`,
      ].join("\n"),
    };
  }

  return {
    subject: "A warm note from past you",
    body: [
      `Hey ${params.name},`,
      "",
      "Hope today's treating you gently. Whatever you've ticked off or left for later, the care you put into getting here still counts.",
      "",
      "There's still plenty of time to pick up what matters to you.",
      "",
      `With love,\n${params.name}`,
    ].join("\n"),
  };
}

export async function generateLetterForDelivery(params: {
  name: string;
  note: string;
  sendDate: string;
  letterNumber?: number;
  totalLetters?: number;
  previousLetters?: PreviousLetterContext[];
}): Promise<
  | { ok: true; subject: string; body: string; source: "distress" | "gemini" }
  | { ok: false }
> {
  if (detectSeriousDistress(params.note)) {
    return {
      ok: true,
      ...buildSupportMessage(params.name),
      source: "distress",
    };
  }

  const aiResult = await generatePreviewLetter(params);
  if (aiResult.ok) {
    return {
      ok: true,
      subject: aiResult.subject,
      body: aiResult.body,
      source: "gemini",
    };
  }

  return { ok: false };
}
