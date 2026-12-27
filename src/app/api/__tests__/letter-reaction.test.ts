import { beforeEach, describe, expect, it, vi } from "vitest";

const { mockLoadAuthorizedLetter, mockIsFirstPreviewLetter, mockFrom, mockUpdate } = vi.hoisted(() => ({
  mockLoadAuthorizedLetter: vi.fn(),
  mockIsFirstPreviewLetter: vi.fn(),
  mockFrom: vi.fn(),
  mockUpdate: vi.fn(),
}));

vi.mock("@/lib/letter-access", () => ({
  loadAuthorizedLetter: mockLoadAuthorizedLetter,
  isFirstPreviewLetter: mockIsFirstPreviewLetter,
}));

vi.mock("@/lib/supabase", () => ({
  getSupabaseServerClient: vi.fn(() => ({
    from: mockFrom,
  })),
}));

import { POST } from "@/app/api/letters/[id]/reaction/route";

describe("POST /api/letters/[id]/reaction", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockIsFirstPreviewLetter.mockResolvedValue(false);
    mockFrom.mockReturnValue({
      update: (values: Record<string, unknown>) => ({
        eq: (col1: string, val1: string) => ({
          eq: (col2: string, val2: string) =>
            mockUpdate(values, col1, val1, col2, val2),
        }),
      }),
    });
  });

  it("returns 401 when unauthenticated", async () => {
    mockLoadAuthorizedLetter.mockResolvedValue({ status: "unauthenticated" });
    const req = new Request("http://localhost:3000/api/letters/l1/reaction", {
      method: "POST",
      body: JSON.stringify({ reaction: "loved_it" }),
    });
    const res = await POST(req, { params: Promise.resolve({ id: "l1" }) });
    expect(res.status).toBe(401);
  });

  it("returns 404 when not owned or missing", async () => {
    mockLoadAuthorizedLetter.mockResolvedValue({ status: "not_found" });
    const req = new Request("http://localhost:3000/api/letters/l1/reaction", {
      method: "POST",
      body: JSON.stringify({ reaction: "loved_it" }),
    });
    const res = await POST(req, { params: Promise.resolve({ id: "l1" }) });
    expect(res.status).toBe(404);
  });

  it("returns 403 when letter is still sealed", async () => {
    mockLoadAuthorizedLetter.mockResolvedValue({
      status: "sealed",
      writerId: "w1",
      sendDate: "2027-06-01",
    });
    const req = new Request("http://localhost:3000/api/letters/l1/reaction", {
      method: "POST",
      body: JSON.stringify({ reaction: "loved_it" }),
    });
    const res = await POST(req, { params: Promise.resolve({ id: "l1" }) });
    expect(res.status).toBe(403);
    expect(mockUpdate).not.toHaveBeenCalled();
  });

  it("allows reacting to the sealed first preview letter", async () => {
    mockLoadAuthorizedLetter.mockResolvedValue({
      status: "sealed",
      writerId: "w1",
      sendDate: "2027-01-15",
    });
    mockIsFirstPreviewLetter.mockResolvedValue(true);
    mockUpdate.mockResolvedValue({ error: null });

    const req = new Request("http://localhost:3000/api/letters/l1/reaction", {
      method: "POST",
      body: JSON.stringify({ reaction: "loved_it" }),
    });
    const res = await POST(req, { params: Promise.resolve({ id: "l1" }) });
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ ok: true, reaction: "loved_it" });
    expect(mockUpdate).toHaveBeenCalledTimes(1);
  });

  it("returns 400 when reaction is invalid", async () => {
    mockLoadAuthorizedLetter.mockResolvedValue({
      status: "open",
      writerId: "w1",
      avatarFile: null,
      sendDate: "2026-12-27",
      subject: "Hi",
      body: "Body",
      reaction: null,
    });
    const req = new Request("http://localhost:3000/api/letters/l1/reaction", {
      method: "POST",
      body: JSON.stringify({ reaction: "invalid_choice" }),
    });
    const res = await POST(req, { params: Promise.resolve({ id: "l1" }) });
    expect(res.status).toBe(400);
    expect(mockUpdate).not.toHaveBeenCalled();
  });

  it("saves a valid reaction on an open owned letter", async () => {
    mockLoadAuthorizedLetter.mockResolvedValue({
      status: "open",
      writerId: "w1",
      avatarFile: null,
      sendDate: "2026-12-27",
      subject: "Hi",
      body: "Body",
      reaction: "loved_it",
    });
    mockUpdate.mockResolvedValue({ error: null });

    const req = new Request("http://localhost:3000/api/letters/l1/reaction", {
      method: "POST",
      body: JSON.stringify({ reaction: "needed_this" }),
    });
    const res = await POST(req, { params: Promise.resolve({ id: "l1" }) });
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ ok: true, reaction: "needed_this" });
    expect(mockUpdate).toHaveBeenCalledWith(
      expect.objectContaining({
        reaction: "needed_this",
        reacted_at: expect.any(String),
      }),
      "id",
      "l1",
      "writer_id",
      "w1"
    );
  });
});
