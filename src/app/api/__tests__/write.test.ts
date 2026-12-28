import { beforeEach, describe, expect, it, vi } from "vitest";

const {
  mockGetUser,
  mockGenerateIntroPreviewLetter,
  mockSendWelcomeEmail,
  mockFrom,
  mockWriterSelectUser,
  mockWriterSelectEmail,
  mockWriterInsert,
  mockWriterUpdate,
  mockLettersInsert,
} = vi.hoisted(() => ({
  mockGetUser: vi.fn(),
  mockGenerateIntroPreviewLetter: vi.fn(),
  mockSendWelcomeEmail: vi.fn(),
  mockFrom: vi.fn(),
  mockWriterSelectUser: vi.fn(),
  mockWriterSelectEmail: vi.fn(),
  mockWriterInsert: vi.fn(),
  mockWriterUpdate: vi.fn(),
  mockLettersInsert: vi.fn(),
}));

vi.mock("next/server", async (importOriginal) => {
  const actual = await importOriginal<typeof import("next/server")>();
  return {
    ...actual,
    after: vi.fn(),
  };
});

vi.mock("@/lib/supabase/server", () => ({
  createSupabaseServerClient: vi.fn(async () => ({
    auth: {
      getUser: mockGetUser,
    },
  })),
}));

vi.mock("@/lib/supabase", () => ({
  getSupabaseServerClient: vi.fn(() => ({
    from: mockFrom,
  })),
}));

vi.mock("@/lib/gemini", () => ({
  generateIntroPreviewLetter: mockGenerateIntroPreviewLetter,
  generateAllLetters: vi.fn().mockResolvedValue({ ok: true, distress: false, letters: [] }),
}));

vi.mock("@/lib/email", () => ({
  sendWelcomeEmail: mockSendWelcomeEmail,
}));

import { POST } from "@/app/api/write/route";

describe("POST /api/write", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockSendWelcomeEmail.mockResolvedValue({ ok: true, id: "welcome-email-1" });

    mockFrom.mockImplementation((table: string) => {
      if (table === "writers") {
        return {
          select: (cols: string) => ({
            eq: (col: string, val: string) => ({
              maybeSingle: () =>
                col === "user_id"
                  ? mockWriterSelectUser(cols, val)
                  : mockWriterSelectEmail(cols, val),
            }),
          }),
          insert: (row: Record<string, unknown>) => ({
            select: () => ({
              single: () => mockWriterInsert(row),
            }),
          }),
          update: (values: Record<string, unknown>) => ({
            eq: (col: string, val: string) =>
              mockWriterUpdate(values, col, val),
          }),
        };
      }
      if (table === "letters") {
        return {
          insert: (rows: Array<Record<string, unknown>>) => ({
            select: () => ({
              order: () => mockLettersInsert(rows),
            }),
          }),
        };
      }
      throw new Error(`Unexpected table: ${table}`);
    });
  });

  it("returns 401 when user is not signed in", async () => {
    mockGetUser.mockResolvedValue({ data: { user: null }, error: null });

    const req = new Request("http://localhost:3000/api/write", {
      method: "POST",
      body: JSON.stringify({}),
    });

    const res = await POST(req);
    expect(res.status).toBe(401);
  });

  it("returns 400 on invalid payload", async () => {
    mockGetUser.mockResolvedValue({
      data: { user: { id: "user-1", email: "user@example.com" } },
      error: null,
    });

    const req = new Request("http://localhost:3000/api/write", {
      method: "POST",
      body: JSON.stringify({
        name: "Alex",
        note: "Hello",
        frequency: "monthly",
        avatar: "invalid.jpeg",
      }),
    });

    const res = await POST(req);
    expect(res.status).toBe(400);
    const json = await res.json();
    expect(json.error).toBe("Please choose a valid avatar.");
  });

  it("returns existing writerId when user already has a note", async () => {
    mockGetUser.mockResolvedValue({
      data: { user: { id: "user-1", email: "user@example.com" } },
      error: null,
    });
    mockWriterSelectUser.mockResolvedValue({
      data: { id: "writer-existing" },
      error: null,
    });

    const req = new Request("http://localhost:3000/api/write", {
      method: "POST",
      body: JSON.stringify({
        name: "Alex",
        note: "Hello",
        frequency: "monthly",
        avatar: "img1.jpeg",
      }),
    });

    const res = await POST(req);
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({
      status: "existing",
      writerId: "writer-existing",
    });
    expect(mockGenerateIntroPreviewLetter).not.toHaveBeenCalled();
  });

  it("saves writer using verified session email, schedules letters, and stores Gemini preview", async () => {
    mockGetUser.mockResolvedValue({
      data: { user: { id: "user-1", email: "Verified@Example.com" } },
      error: null,
    });
    mockWriterSelectUser.mockResolvedValue({ data: null, error: null });
    mockWriterSelectEmail.mockResolvedValue({ data: null, error: null });
    mockWriterInsert.mockResolvedValue({
      data: { id: "writer-new" },
      error: null,
    });
    mockLettersInsert.mockResolvedValue({
      data: [{ id: "letter-1", send_date: "2027-01-25" }],
      error: null,
    });
    mockGenerateIntroPreviewLetter.mockResolvedValue({
      ok: true,
      subject: "Gearing up for 2027",
      body: "Hey Alex...",
    });
    mockWriterUpdate.mockResolvedValue({ error: null });

    const req = new Request("http://localhost:3000/api/write", {
      method: "POST",
      body: JSON.stringify({
        name: "Alex",
        email: "spoofed@evil.com",
        note: "Stay curious.",
        frequency: "monthly",
        avatar: "img4.jpeg",
      }),
    });

    const res = await POST(req);
    expect(res.status).toBe(201);
    expect(await res.json()).toEqual({
      status: "created",
      writerId: "writer-new",
      aiError: null,
      welcomeEmailSent: true,
    });
    expect(mockSendWelcomeEmail).toHaveBeenCalledTimes(1);
    expect(mockSendWelcomeEmail).toHaveBeenCalledWith(
      expect.objectContaining({
        to: "verified@example.com",
        name: "Alex",
        writerId: "writer-new",
        previewSubject: "Gearing up for 2027",
      })
    );

    expect(mockWriterInsert).toHaveBeenCalledWith({
      user_id: "user-1",
      name: "Alex",
      email: "verified@example.com",
      note: "Stay curious.",
      frequency: "monthly",
      avatar: { file: "img4.jpeg" },
      confirmed: true,
    });
    expect(mockWriterUpdate).toHaveBeenCalledWith(
      { intro_subject: "Gearing up for 2027", intro_body: "Hey Alex..." },
      "id",
      "writer-new"
    );
  });

  it("handles Gemini failure gracefully while still returning 201", async () => {
    mockGetUser.mockResolvedValue({
      data: { user: { id: "user-1", email: "user@example.com" } },
      error: null,
    });
    mockWriterSelectUser.mockResolvedValue({ data: null, error: null });
    mockWriterSelectEmail.mockResolvedValue({ data: null, error: null });
    mockWriterInsert.mockResolvedValue({
      data: { id: "writer-new" },
      error: null,
    });
    mockLettersInsert.mockResolvedValue({
      data: [{ id: "letter-1", send_date: "2027-01-25" }],
      error: null,
    });
    mockGenerateIntroPreviewLetter.mockResolvedValue({
      ok: false,
      error: "AI unavailable",
    });
    mockSendWelcomeEmail.mockResolvedValue({
      ok: false,
      error: "Resend error",
    });

    const req = new Request("http://localhost:3000/api/write", {
      method: "POST",
      body: JSON.stringify({
        name: "Alex",
        note: "Stay curious.",
        frequency: "random",
        avatar: "img2.jpeg",
      }),
    });

    const res = await POST(req);
    expect(res.status).toBe(201);
    expect(await res.json()).toEqual({
      status: "created",
      writerId: "writer-new",
      aiError: "AI unavailable",
      welcomeEmailSent: false,
    });
    expect(mockWriterUpdate).not.toHaveBeenCalled();
  });
});
