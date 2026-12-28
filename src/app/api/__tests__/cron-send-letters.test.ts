import { NextRequest } from "next/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const {
  mockQueryDueLetters,
  mockQueryEmptyFutureLetters,
  mockClaimLetter,
  mockUpdateLetter,
  mockReleaseClaim,
  mockCountRemaining,
  mockGenerateLetterForDelivery,
  mockGenerateAllLetters,
  mockBuildBackupLetter,
  mockSendLetterEmail,
} = vi.hoisted(() => ({
  mockQueryDueLetters: vi.fn(),
  mockQueryEmptyFutureLetters: vi.fn(),
  mockClaimLetter: vi.fn(),
  mockUpdateLetter: vi.fn(),
  mockReleaseClaim: vi.fn(),
  mockCountRemaining: vi.fn(),
  mockGenerateLetterForDelivery: vi.fn(),
  mockGenerateAllLetters: vi.fn(),
  mockBuildBackupLetter: vi.fn(),
  mockSendLetterEmail: vi.fn(),
}));

vi.mock("@/lib/supabase", () => ({
  getSupabaseServerClient: vi.fn(() => ({
    from: () => ({
      select: (cols: string, opts?: { count?: string; head?: boolean }) => {
        if (opts?.head) {
          return {
            lte: () => ({
              is: () => ({
                eq: () => ({
                  is: () => mockCountRemaining(),
                }),
              }),
            }),
          };
        }
        if (cols === "id, send_date, subject, body") {
          return {
            eq: () => ({
              order: () =>
                Promise.resolve({
                  data: [
                    {
                      id: "letter-1",
                      send_date: "2027-01-01",
                      subject: null,
                      body: null,
                    },
                    {
                      id: "letter-2",
                      send_date: "2027-02-01",
                      subject: "Already written",
                      body: "Dear Alex...",
                    },
                  ],
                  error: null,
                }),
            }),
          };
        }
        return {
          lte: () => ({
            is: () => ({
              eq: () => ({
                is: () => ({
                  or: () => ({
                    order: () => ({
                      limit: () => mockQueryDueLetters(),
                    }),
                  }),
                }),
              }),
            }),
          }),
          gt: () => ({
            is: () => ({
              is: () => ({
                is: () => ({
                  eq: () => ({
                    is: () => ({
                      order: () => ({
                        limit: () => mockQueryEmptyFutureLetters(),
                      }),
                    }),
                  }),
                }),
              }),
            }),
          }),
        };
      },
      update: (values: Record<string, unknown>) => {
        if ("claimed_at" in values && values.claimed_at !== null) {
          return {
            eq: (col: string, id: string) => ({
              is: () => ({
                or: () => ({
                  select: () => ({
                    maybeSingle: () => mockClaimLetter(id, values),
                  }),
                }),
              }),
            }),
          };
        }
        if ("claimed_at" in values && values.claimed_at === null) {
          return {
            eq: (_col: string, id: string) => ({
              is: () => mockReleaseClaim(id, values),
            }),
          };
        }
        return {
          eq: (_col: string, id: string) => {
            const directResult = mockUpdateLetter(id, values);
            return {
              then: (
                onFulfilled?: (v: unknown) => unknown,
                onRejected?: (e: unknown) => unknown
              ) => Promise.resolve(directResult).then(onFulfilled, onRejected),
              is: () => ({
                is: () => mockUpdateLetter(id, values),
              }),
            };
          },
        };
      },
    }),
  })),
}));

vi.mock("@/lib/gemini", () => ({
  generateLetterForDelivery: mockGenerateLetterForDelivery,
  generateAllLetters: mockGenerateAllLetters,
  buildBackupLetter: mockBuildBackupLetter,
}));

vi.mock("@/lib/email", () => ({
  sendLetterEmail: mockSendLetterEmail,
}));

import { GET } from "@/app/api/cron/send-letters/route";

describe("GET /api/cron/send-letters", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.stubEnv("CRON_SECRET", "super-secret-cron-token");
    mockQueryEmptyFutureLetters.mockResolvedValue({ data: [], error: null });
  });

  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("returns 401 when Authorization header is missing or invalid", async () => {
    const reqNoAuth = new NextRequest(
      "http://localhost:3000/api/cron/send-letters"
    );
    expect((await GET(reqNoAuth)).status).toBe(401);

    const reqBadAuth = new NextRequest(
      "http://localhost:3000/api/cron/send-letters",
      {
        headers: { authorization: "Bearer wrong-secret" },
      }
    );
    expect((await GET(reqBadAuth)).status).toBe(401);
  });

  it("sends at most one letter per writer per run, generates missing text, and uses letter id as idempotencyKey", async () => {
    mockQueryDueLetters.mockResolvedValue({
      data: [
        {
          id: "letter-1",
          writer_id: "writer-1",
          send_date: "2027-01-01",
          subject: null,
          body: null,
          claimed_at: null,
          writers: {
            id: "writer-1",
            name: "Alex",
            email: "alex@example.com",
            note: "Keep going",
            avatar: { file: "img1.jpeg" },
            confirmed: true,
            unsubscribed_at: null,
          },
        },
        {
          id: "letter-2",
          writer_id: "writer-1",
          send_date: "2027-02-01",
          subject: "Already written",
          body: "Dear Alex...",
          claimed_at: null,
          writers: {
            id: "writer-1",
            name: "Alex",
            email: "alex@example.com",
            note: "Keep going",
            avatar: { file: "img1.jpeg" },
            confirmed: true,
            unsubscribed_at: null,
          },
        },
      ],
      error: null,
    });
    mockClaimLetter.mockResolvedValue({ data: { id: "letter-1" }, error: null });
    mockGenerateLetterForDelivery.mockResolvedValue({
      ok: true,
      subject: "Generated Subject",
      body: "Dear Alex,\n\nHello!\n\nWith love, your past self",
      source: "gemini",
    });
    mockUpdateLetter.mockResolvedValue({ error: null });
    mockSendLetterEmail.mockResolvedValue({ ok: true, id: "resend-1" });
    mockCountRemaining.mockResolvedValue({ count: 1, error: null });

    const req = new NextRequest(
      "http://localhost:3000/api/cron/send-letters",
      {
        headers: { authorization: "Bearer super-secret-cron-token" },
      }
    );

    const res = await GET(req);
    expect(res.status).toBe(200);
    const json = await res.json();
    expect(json.sent).toBe(1);
    expect(json.failed).toBe(0);
    expect(json.remaining).toBe(1);

    expect(mockClaimLetter).toHaveBeenCalledTimes(1);
    expect(mockSendLetterEmail).toHaveBeenCalledWith(
      expect.objectContaining({
        to: "alex@example.com",
        subject: "Generated Subject",
        writerId: "writer-1",
        idempotencyKey: "letter-1",
      })
    );
    expect(mockUpdateLetter).toHaveBeenCalledWith(
      "letter-1",
      expect.objectContaining({ sent_at: expect.any(String) })
    );
  });

  it("releases claim on Resend failure so it can retry next day", async () => {
    mockQueryDueLetters.mockResolvedValue({
      data: [
        {
          id: "letter-fail",
          writer_id: "writer-2",
          send_date: "2027-01-01",
          subject: "Preset subject",
          body: "Dear Sam...",
          claimed_at: null,
          writers: {
            id: "writer-2",
            name: "Sam",
            email: "sam@example.com",
            note: "Hello",
            confirmed: true,
            unsubscribed_at: null,
          },
        },
      ],
      error: null,
    });
    mockClaimLetter.mockResolvedValue({
      data: { id: "letter-fail" },
      error: null,
    });
    mockSendLetterEmail.mockResolvedValue({
      ok: false,
      error: "Resend temporary error",
    });
    mockReleaseClaim.mockResolvedValue({ error: null });
    mockCountRemaining.mockResolvedValue({ count: 1, error: null });

    const req = new NextRequest(
      "http://localhost:3000/api/cron/send-letters",
      {
        headers: { authorization: "Bearer super-secret-cron-token" },
      }
    );

    const res = await GET(req);
    expect(res.status).toBe(200);
    const json = await res.json();
    expect(json.sent).toBe(0);
    expect(json.failed).toBe(1);
    expect(json.remaining).toBe(1);
    expect(mockReleaseClaim).toHaveBeenCalledWith("letter-fail", {
      claimed_at: null,
    });
  });

  it("defers sending for 2 failed days when Gemini fails, then sends warm backup on day 3", async () => {
    mockQueryDueLetters.mockResolvedValue({
      data: [
        {
          id: "letter-retry",
          writer_id: "writer-3",
          send_date: "2027-01-01",
          subject: null,
          body: null,
          claimed_at: null,
          generation_attempts: 0,
          writers: {
            id: "writer-3",
            name: "Priya",
            email: "priya@example.com",
            note: "Keep going",
            confirmed: true,
            unsubscribed_at: null,
          },
        },
      ],
      error: null,
    });
    mockClaimLetter.mockResolvedValue({
      data: { id: "letter-retry" },
      error: null,
    });
    mockGenerateLetterForDelivery.mockResolvedValue({ ok: false });
    mockReleaseClaim.mockResolvedValue({ error: null });
    mockCountRemaining.mockResolvedValue({ count: 1, error: null });

    const req1 = new NextRequest(
      "http://localhost:3000/api/cron/send-letters",
      {
        headers: { authorization: "Bearer super-secret-cron-token" },
      }
    );
    const res1 = await GET(req1);
    expect(res1.status).toBe(200);
    const json1 = await res1.json();
    expect(json1.sent).toBe(0);
    expect(mockBuildBackupLetter).not.toHaveBeenCalled();
    expect(mockSendLetterEmail).not.toHaveBeenCalled();
    expect(mockReleaseClaim).toHaveBeenCalledWith("letter-retry", {
      claimed_at: null,
      generation_attempts: 1,
    });

    // Day 3 (generation_attempts: 2 -> attempt 3): uses backup letter and sends
    vi.clearAllMocks();
    mockQueryDueLetters.mockResolvedValue({
      data: [
        {
          id: "letter-retry",
          writer_id: "writer-3",
          send_date: "2027-01-01",
          subject: null,
          body: null,
          claimed_at: null,
          generation_attempts: 2,
          writers: {
            id: "writer-3",
            name: "Priya",
            email: "priya@example.com",
            note: "Keep going",
            confirmed: true,
            unsubscribed_at: null,
          },
        },
      ],
      error: null,
    });
    mockClaimLetter.mockResolvedValue({
      data: { id: "letter-retry" },
      error: null,
    });
    mockGenerateLetterForDelivery.mockResolvedValue({ ok: false });
    mockBuildBackupLetter.mockReturnValue({
      subject: "A little note from past you",
      body: "Dear Priya,\n\nWarm backup.\n\nWith love,\nPriya",
    });
    mockUpdateLetter.mockResolvedValue({ error: null });
    mockSendLetterEmail.mockResolvedValue({ ok: true, id: "resend-backup" });
    mockCountRemaining.mockResolvedValue({ count: 0, error: null });

    const req3 = new NextRequest(
      "http://localhost:3000/api/cron/send-letters",
      {
        headers: { authorization: "Bearer super-secret-cron-token" },
      }
    );
    const res3 = await GET(req3);
    expect(res3.status).toBe(200);
    const json3 = await res3.json();
    expect(json3.sent).toBe(1);
    expect(mockBuildBackupLetter).toHaveBeenCalledWith({
      name: "Priya",
      note: "Keep going",
    });
    expect(mockSendLetterEmail).toHaveBeenCalledTimes(1);
  });

  it("backfills empty future letters with one batch call per writer (max 2 writers) and never overwrites existing text", async () => {
    mockQueryDueLetters.mockResolvedValue({ data: [], error: null });
    mockCountRemaining.mockResolvedValue({ count: 0, error: null });
    mockQueryEmptyFutureLetters.mockResolvedValue({
      data: [
        {
          id: "w1-existing",
          writer_id: "writer-1",
          send_date: "2027-02-01",
          subject: "Already filled",
          body: "Existing body",
          writers: { id: "writer-1", name: "Asha", note: "Note 1", confirmed: true, unsubscribed_at: null },
        },
        {
          id: "w1-empty-1",
          writer_id: "writer-1",
          send_date: "2027-03-01",
          subject: null,
          body: null,
          writers: { id: "writer-1", name: "Asha", note: "Note 1", confirmed: true, unsubscribed_at: null },
        },
        {
          id: "w1-empty-2",
          writer_id: "writer-1",
          send_date: "2027-04-01",
          subject: null,
          body: null,
          writers: { id: "writer-1", name: "Asha", note: "Note 1", confirmed: true, unsubscribed_at: null },
        },
        {
          id: "w2-empty-1",
          writer_id: "writer-2",
          send_date: "2027-03-15",
          subject: null,
          body: null,
          writers: { id: "writer-2", name: "Bala", note: "Note 2", confirmed: true, unsubscribed_at: null },
        },
        {
          id: "w3-empty-1",
          writer_id: "writer-3",
          send_date: "2027-03-20",
          subject: null,
          body: null,
          writers: { id: "writer-3", name: "Chitra", note: "Note 3", confirmed: true, unsubscribed_at: null },
        },
        {
          id: "w4-empty-1",
          writer_id: "writer-4",
          send_date: "2027-03-25",
          subject: null,
          body: null,
          writers: { id: "writer-4", name: "Dev", note: "Note 4", confirmed: true, unsubscribed_at: null },
        },
      ],
      error: null,
    });

    mockGenerateAllLetters.mockImplementation(
      async ({ name, sendDates }: { name: string; sendDates: string[] }) => ({
        ok: true,
        distress: false,
        letters: sendDates.map((sendDate) => ({
          sendDate,
          subject: `Subject for ${name} ${sendDate}`,
          body: `Body for ${name} ${sendDate}`,
        })),
      })
    );
    mockUpdateLetter.mockResolvedValue({ error: null });

    const req = new NextRequest(
      "http://localhost:3000/api/cron/send-letters",
      {
        headers: { authorization: "Bearer super-secret-cron-token" },
      }
    );

    const res = await GET(req);
    expect(res.status).toBe(200);
    const json = await res.json();

    expect(json.backfilledWriters).toBe(2);
    expect(json.backfilledLetters).toBe(3);
    expect(mockGenerateAllLetters).toHaveBeenCalledTimes(2);
    expect(mockGenerateAllLetters).toHaveBeenNthCalledWith(1, {
      name: "Asha",
      note: "Note 1",
      sendDates: ["2027-03-01", "2027-04-01"],
      totalBudgetMs: expect.any(Number),
    });
    expect(mockUpdateLetter).not.toHaveBeenCalledWith(
      "w1-existing",
      expect.anything()
    );
  });
});
