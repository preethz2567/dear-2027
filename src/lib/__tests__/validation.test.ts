import { describe, expect, it } from "vitest";
import {
  MAX_NAME_LENGTH,
  MAX_NOTE_LENGTH,
  validateWriteInput,
} from "@/lib/validation";

describe("validateWriteInput", () => {
  const validPayload = {
    name: "  Alex  ",
    note: "  Keep building things that matter.  ",
    frequency: "monthly",
    avatar: "img1.jpeg",
  };

  it("accepts valid input and trims name and note", () => {
    const result = validateWriteInput(validPayload);
    expect(result).toEqual({
      ok: true,
      data: {
        name: "Alex",
        note: "Keep building things that matter.",
        frequency: "monthly",
        avatar: "img1.jpeg",
      },
    });
  });

  it("accepts boundary lengths for name (50) and note (1000)", () => {
    const result = validateWriteInput({
      ...validPayload,
      name: "a".repeat(MAX_NAME_LENGTH),
      note: "b".repeat(MAX_NOTE_LENGTH),
      frequency: "random",
      avatar: "img13.jpeg",
    });
    expect(result.ok).toBe(true);
  });

  it("rejects non-object payloads", () => {
    expect(validateWriteInput(null).ok).toBe(false);
    expect(validateWriteInput("text").ok).toBe(false);
  });

  it("rejects unknown or missing avatars", () => {
    expect(validateWriteInput({ ...validPayload, avatar: undefined })).toEqual({
      ok: false,
      error: "Please choose a valid avatar.",
    });
    expect(
      validateWriteInput({ ...validPayload, avatar: "img99.jpeg" })
    ).toEqual({
      ok: false,
      error: "Please choose a valid avatar.",
    });
    expect(
      validateWriteInput({ ...validPayload, avatar: "../secret.png" })
    ).toEqual({
      ok: false,
      error: "Please choose a valid avatar.",
    });
  });

  it("rejects empty or overlong names", () => {
    expect(validateWriteInput({ ...validPayload, name: "   " })).toEqual({
      ok: false,
      error: "Name is required.",
    });
    expect(
      validateWriteInput({
        ...validPayload,
        name: "a".repeat(MAX_NAME_LENGTH + 1),
      })
    ).toEqual({
      ok: false,
      error: `Name must be ${MAX_NAME_LENGTH} characters or fewer.`,
    });
  });

  it("rejects empty or overlong notes", () => {
    expect(validateWriteInput({ ...validPayload, note: "   " })).toEqual({
      ok: false,
      error: "Note is required.",
    });
    expect(
      validateWriteInput({
        ...validPayload,
        note: "b".repeat(MAX_NOTE_LENGTH + 1),
      })
    ).toEqual({
      ok: false,
      error: `Note must be ${MAX_NOTE_LENGTH} characters or fewer.`,
    });
  });

  it("rejects invalid frequency", () => {
    expect(validateWriteInput({ ...validPayload, frequency: "weekly" })).toEqual({
      ok: false,
      error: "Frequency must be either 'monthly' or 'random'.",
    });
  });
});
