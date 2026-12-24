export const MAX_NAME_LENGTH = 50;
export const MAX_NOTE_LENGTH = 1000;
export const MAX_EMAIL_LENGTH = 254;

export type Frequency = "monthly" | "random";

export interface ValidatedWriteInput {
  name: string;
  email: string;
  note: string;
  frequency: Frequency;
}

export type ValidationResult =
  | { ok: true; data: ValidatedWriteInput }
  | { ok: false; error: string };

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function validateWriteInput(payload: unknown): ValidationResult {
  if (!payload || typeof payload !== "object") {
    return { ok: false, error: "Invalid request body." };
  }

  const record = payload as Record<string, unknown>;

  const rawName = typeof record.name === "string" ? record.name.trim() : "";
  if (!rawName) {
    return { ok: false, error: "Name is required." };
  }
  if (rawName.length > MAX_NAME_LENGTH) {
    return {
      ok: false,
      error: `Name must be ${MAX_NAME_LENGTH} characters or fewer.`,
    };
  }

  const rawEmail =
    typeof record.email === "string" ? record.email.trim().toLowerCase() : "";
  if (!rawEmail || rawEmail.length > MAX_EMAIL_LENGTH || !EMAIL_REGEX.test(rawEmail)) {
    return { ok: false, error: "Please enter a valid email address." };
  }

  const rawNote = typeof record.note === "string" ? record.note.trim() : "";
  if (!rawNote) {
    return { ok: false, error: "Note is required." };
  }
  if (rawNote.length > MAX_NOTE_LENGTH) {
    return {
      ok: false,
      error: `Note must be ${MAX_NOTE_LENGTH} characters or fewer.`,
    };
  }

  const rawFrequency = record.frequency;
  if (rawFrequency !== "monthly" && rawFrequency !== "random") {
    return {
      ok: false,
      error: "Frequency must be either 'monthly' or 'random'.",
    };
  }

  return {
    ok: true,
    data: {
      name: rawName,
      email: rawEmail,
      note: rawNote,
      frequency: rawFrequency,
    },
  };
}
