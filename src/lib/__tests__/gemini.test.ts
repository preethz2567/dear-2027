import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const { mockGenerateContent } = vi.hoisted(() => ({
  mockGenerateContent: vi.fn(),
}));

vi.mock("@google/genai", () => {
  class MockGoogleGenAI {
    models = {
      generateContent: mockGenerateContent,
    };
  }
  return {
    GoogleGenAI: MockGoogleGenAI,
    ThinkingLevel: { LOW: "LOW" },
    Type: {
      OBJECT: "OBJECT",
      STRING: "STRING",
      BOOLEAN: "BOOLEAN",
      ARRAY: "ARRAY",
    },
  };
});

import {
  buildBackupLetter,
  detectBackupLanguage,
  findDisallowedLetterPattern,
  generateAllLetters,
  generateLetterForDelivery,
  generatePreviewLetter,
  normalizeLetterBody,
  stripLeadingDateLine,
} from "@/lib/gemini";

describe("detectBackupLanguage and buildBackupLetter", () => {
  it("detects English, Tanglish, Hinglish, Tamil, and Hindi, falling back to English", () => {
    expect(detectBackupLanguage("Just keep shipping in 2027.")).toBe("english");
    expect(detectBackupLanguage("Machan romba nalla iru da")).toBe("tanglish");
    expect(detectBackupLanguage("Yaar bahut kaam hai, thoda rest karna")).toBe("hinglish");
    expect(detectBackupLanguage("இந்த வருடம் நன்றாக இருக்கட்டும்")).toBe("tamil");
    expect(detectBackupLanguage("इस साल अपना ध्यान रखना")).toBe("hindi");
    expect(detectBackupLanguage("Bonjour mon ami")).toBe("english");
  });

  it("builds warm backup letters without dates, signed with writer name, in matching language", () => {
    const tanglish = buildBackupLetter({
      name: "Karthik",
      note: "machan romba work irukku",
    });
    expect(tanglish.body).toContain("nambikkai vai");
    expect(tanglish.body).toContain("Karthik");
    expect(tanglish.subject).not.toMatch(/202\d/);
    expect(tanglish.body).not.toMatch(/202\d-\d{2}-\d{2}/);

    const hinglish = buildBackupLetter({
      name: "Riya",
      note: "yaar bahut tension hai",
    });
    expect(hinglish.body).toContain("Apna khayal rakhna");
    expect(hinglish.body).toContain("Riya");
    expect(hinglish.subject).not.toMatch(/202\d/);

    const english = buildBackupLetter({
      name: "Marie",
      note: "Bonjour 2027",
    });
    expect(english.body).toContain("There's still plenty of time");
    expect(english.body).toContain("With love,\nMarie");
    expect(english.subject).not.toMatch(/202\d/);
  });
});

const CLEAN_LONG_BODY = `Hey Alex,\n\n${Array.from({ length: 100 }, () => "word").join(" ")}\n\nAlex`;

describe("generateAllLetters and generatePreviewLetter", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.stubEnv("GEMINI_API_KEY", "test-gemini-key");
  });

  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("generates all letters in one Gemini call and maps them to sendDates", async () => {
    mockGenerateContent.mockResolvedValue({
      text: JSON.stringify({
        distress: false,
        letters: [
          {
            sendDate: "2027-01-05",
            subject: "Fresh start",
            body: `2027-01-05\n\n${CLEAN_LONG_BODY}`,
          },
          {
            sendDate: "2027-02-05",
            subject: "Checking in",
            body: `2027-02-05\n\n${CLEAN_LONG_BODY}`,
          },
        ],
      }),
    });

    const result = await generateAllLetters({
      name: "Alex",
      note: "Finish my project and call mom.",
      sendDates: ["2027-01-05", "2027-02-05"],
    });

    expect(mockGenerateContent).toHaveBeenCalledTimes(1);
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.distress).toBe(false);
      expect(result.letters).toHaveLength(2);
      expect(result.letters[0].sendDate).toBe("2027-01-05");
      expect(result.letters[1].subject).toBe("Checking in");
      expect(result.model).toBe("gemini-3.8-flash");
    }
  });

  it("retries gemini-3.8-flash on 503/429 before falling back to gemini-3.5-flash-lite in batch", async () => {
    mockGenerateContent
      .mockRejectedValueOnce({ status: 503, message: "Busy" })
      .mockRejectedValueOnce({ status: 429, message: "Rate limit" })
      .mockRejectedValueOnce({ status: 504, message: "Deadline" })
      .mockResolvedValueOnce({
        text: JSON.stringify({
          distress: false,
          letters: [
            {
              sendDate: "2027-01-05",
              subject: "Start",
              body: `2027-01-05\n\n${CLEAN_LONG_BODY}`,
            },
          ],
        }),
      });

    const result = await generateAllLetters({
      name: "Alex",
      note: "Keep going",
      sendDates: ["2027-01-05"],
    });

    expect(mockGenerateContent).toHaveBeenCalledTimes(4);
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.model).toBe("gemini-3.5-flash-lite");
    }
  });

  it("returns support message for all dates when distress is detected upfront", async () => {
    const result = await generateAllLetters({
      name: "Alex",
      note: "I want to die",
      sendDates: ["2027-01-05", "2027-02-05"],
    });

    expect(mockGenerateContent).not.toHaveBeenCalled();
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.distress).toBe(true);
      expect(result.letters[0].body).toContain("14416");
    }
  });

  it("returns support message when Gemini flags distress=true in another language", async () => {
    mockGenerateContent.mockResolvedValue({
      text: JSON.stringify({
        distress: true,
        subject: "",
        body: "",
      }),
    });

    const result = await generatePreviewLetter({
      name: "Ken",
      note: "もう生きたくない",
      sendDate: "2027-01-15",
    });

    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.body).toContain("14416");
      expect(result.body).toContain("https://findahelpline.com");
    }
  });

  it("returns ok: false when Gemini fails at delivery time instead of immediate backup", async () => {
    mockGenerateContent.mockRejectedValue({ status: 400, message: "Bad request" });

    const delivery = await generateLetterForDelivery({
      name: "Asha",
      note: "yaar 2027 mein thoda sukoon chahiye",
      sendDate: "2027-03-01",
    });

    expect(delivery).toEqual({ ok: false });
  });

  it("removes duplicate leading date lines via stripLeadingDateLine", () => {
    expect(stripLeadingDateLine("27 December 2026\n\nDear Alex,\n\nHi!")).toBe(
      "Dear Alex,\n\nHi!"
    );
    expect(stripLeadingDateLine("2027-01-05\nDear Alex,\n\nHi!")).toBe(
      "Dear Alex,\n\nHi!"
    );
    expect(stripLeadingDateLine("05.01.2027\n\nDear Alex,\n\nHi!")).toBe(
      "Dear Alex,\n\nHi!"
    );
  });

  it("removes duplicate trailing sign-offs via normalizeLetterBody", () => {
    const raw =
      "05.01.2027\n\nDear Alex,\n\nHope January started gently.\n\nWarmly,\nWith love, your past self";
    const cleaned = normalizeLetterBody(raw);
    expect(cleaned).not.toContain("Warmly,");
    expect(cleaned).toContain("With love, your past self");
  });

  it("detects invented memories and insults and retries once", async () => {
    expect(findDisallowedLetterPattern("Remember when we used to skip?")).toBe(
      "invented memory (remember when)"
    );
    expect(findDisallowedLetterPattern("Like you usually do every Monday.")).toBe(
      "invented habit (like you usually do)"
    );
    expect(findDisallowedLetterPattern("You survived a tough year.")).toBe(
      "invented outcome (you survived)"
    );
    expect(findDisallowedLetterPattern("I remember last Tuesday.")).toBe(
      "invented memory (I remember)"
    );
    expect(findDisallowedLetterPattern("Sach me thappad padega.")).toBe(
      "insult or threat"
    );
    expect(
      findDisallowedLetterPattern("Yo, if this week felt heavy, close the tab.")
    ).toBeNull();

    mockGenerateContent
      .mockResolvedValueOnce({
        text: JSON.stringify({
          distress: false,
          subject: "Draft 1",
          body: "Yo Alex,\n\nRemember when we skipped the gym?\n\nAlex",
        }),
      })
      .mockResolvedValueOnce({
        text: JSON.stringify({
          distress: false,
          subject: "Draft 2",
          body: CLEAN_LONG_BODY,
        }),
      });

    const preview = await generatePreviewLetter({
      name: "Alex",
      note: "Finish portfolio",
      sendDate: "2027-02-01",
    });

    expect(mockGenerateContent).toHaveBeenCalledTimes(2);
    expect(preview).toEqual({
      ok: true,
      subject: "Draft 2",
      body: CLEAN_LONG_BODY,
    });

    vi.clearAllMocks();
    mockGenerateContent
      .mockResolvedValueOnce({
        text: JSON.stringify({
          distress: false,
          letters: [
            {
              sendDate: "2027-03-01",
              subject: "Bad batch",
              body: "Hey Alex,\n\nYou survived January!\n\nAlex",
            },
          ],
        }),
      })
      .mockResolvedValueOnce({
        text: JSON.stringify({
          distress: false,
          letters: [
            {
              sendDate: "2027-03-01",
              subject: "Clean batch",
              body: CLEAN_LONG_BODY,
            },
          ],
        }),
      });

    const batch = await generateAllLetters({
      name: "Alex",
      note: "Finish portfolio",
      sendDates: ["2027-03-01"],
    });

    expect(mockGenerateContent).toHaveBeenCalledTimes(2);
    expect(batch.ok).toBe(true);
    if (batch.ok) {
      expect(batch.letters[0].subject).toBe("Clean batch");
    }

    vi.clearAllMocks();
    mockGenerateContent
      .mockResolvedValueOnce({
        text: JSON.stringify({
          distress: false,
          letters: [
            {
              sendDate: "2027-04-01",
              subject: "Too short",
              body: "Yo Alex,\n\nJust 10 words here.\n\nAlex",
            },
          ],
        }),
      })
      .mockResolvedValueOnce({
        text: JSON.stringify({
          distress: false,
          letters: [
            {
              sendDate: "2027-04-01",
              subject: "Expanded",
              body: CLEAN_LONG_BODY,
            },
          ],
        }),
      });

    const expandedBatch = await generateAllLetters({
      name: "Alex",
      note: "Finish portfolio",
      sendDates: ["2027-04-01"],
    });

    expect(mockGenerateContent).toHaveBeenCalledTimes(2);
    expect(expandedBatch.ok).toBe(true);
    if (expandedBatch.ok) {
      expect(expandedBatch.letters[0].subject).toBe("Expanded");
    }
  });
});
