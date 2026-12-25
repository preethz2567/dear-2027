import { isValidAvatarFile, type AvatarFile } from "./avatars";

export const MAX_NAME_LENGTH = 50;
export const MAX_NOTE_LENGTH = 1000;

export type Frequency = "monthly" | "random";

export interface ValidatedWriteInput {
  name: string;
  note: string;
  frequency: Frequency;
  avatar: AvatarFile;
}

export type ValidationResult =
  | { ok: true; data: ValidatedWriteInput }
  | { ok: false; error: string };

export function validateWriteInput(payload: unknown): ValidationResult {
  if (!payload || typeof payload !== "object") {
    return { ok: false, error: "Invalid request body." };
  }

  const record = payload as Record<string, unknown>;

  if (!isValidAvatarFile(record.avatar)) {
    return { ok: false, error: "Please choose a valid avatar." };
  }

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
      note: rawNote,
      frequency: rawFrequency,
      avatar: record.avatar,
    },
  };
}
