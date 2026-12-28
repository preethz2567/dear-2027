import { beforeEach, describe, expect, it, vi } from "vitest";

const mockGetUser = vi.fn();
const mockFrom = vi.fn();
const mockGetTodayInKolkata = vi.fn();

vi.mock("@/lib/supabase/server", () => ({
  createSupabaseServerClient: vi.fn(async () => ({
    auth: { getUser: mockGetUser },
  })),
}));

vi.mock("@/lib/supabase", () => ({
  getSupabaseServerClient: vi.fn(() => ({
    from: mockFrom,
  })),
}));

vi.mock("@/lib/letter-access", () => ({
  getTodayInKolkata: () => mockGetTodayInKolkata(),
}));

import { POST } from "@/app/api/occasions/[key]/reaction/route";

describe("POST /api/occasions/[key]/reaction", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockGetTodayInKolkata.mockReturnValue("2027-01-01");
  });

  function mockSupabaseTables(options: {
    writerId?: string | null;
    deliveryExists?: boolean;
    updateError?: { message: string } | null;
  }) {
    const updateEq2 = vi.fn(async () => ({
      error: options.updateError ?? null,
    }));
    const updateEq1 = vi.fn(() => ({ eq: updateEq2 }));
    const updateFn = vi.fn(() => ({ eq: updateEq1 }));

    mockFrom.mockImplementation((table: string) => {
      if (table === "writers") {
        return {
          select: () => ({
            eq: () => ({
              maybeSingle: async () => ({
                data: options.writerId ? { id: options.writerId } : null,
                error: null,
              }),
            }),
          }),
        };
      }
      if (table === "occasion_deliveries") {
        return {
          select: () => ({
            eq: () => ({
              eq: () => ({
                maybeSingle: async () => ({
                  data: options.deliveryExists
                    ? { occasion_key: "new-year-2027" }
                    : null,
                  error: null,
                }),
              }),
            }),
          }),
          update: updateFn,
        };
      }
      throw new Error(`Unexpected table: ${table}`);
    });

    return { updateFn };
  }

  it("returns 404 for unknown occasion key", async () => {
    const req = new Request(
      "http://localhost:3000/api/occasions/unknown-key/reaction",
      {
        method: "POST",
        body: JSON.stringify({ reaction: "loved_it" }),
      }
    );
    const res = await POST(req, {
      params: Promise.resolve({ key: "unknown-key" }),
    });
    expect(res.status).toBe(404);
  });

  it("returns 401 when unauthenticated", async () => {
    mockGetUser.mockResolvedValue({ data: { user: null } });
    const req = new Request(
      "http://localhost:3000/api/occasions/new-year-2027/reaction",
      {
        method: "POST",
        body: JSON.stringify({ reaction: "loved_it" }),
      }
    );
    const res = await POST(req, {
      params: Promise.resolve({ key: "new-year-2027" }),
    });
    expect(res.status).toBe(401);
  });

  it("returns 403 when occasion is still sealed", async () => {
    mockGetUser.mockResolvedValue({ data: { user: { id: "u-1" } } });
    mockGetTodayInKolkata.mockReturnValue("2026-12-28");
    mockSupabaseTables({ writerId: "w-1", deliveryExists: true });

    const req = new Request(
      "http://localhost:3000/api/occasions/new-year-2027/reaction",
      {
        method: "POST",
        body: JSON.stringify({ reaction: "loved_it" }),
      }
    );
    const res = await POST(req, {
      params: Promise.resolve({ key: "new-year-2027" }),
    });
    expect(res.status).toBe(403);
  });

  it("returns 400 when reaction is invalid", async () => {
    mockGetUser.mockResolvedValue({ data: { user: { id: "u-1" } } });
    mockSupabaseTables({ writerId: "w-1", deliveryExists: true });

    const req = new Request(
      "http://localhost:3000/api/occasions/new-year-2027/reaction",
      {
        method: "POST",
        body: JSON.stringify({ reaction: "invalid_choice" }),
      }
    );
    const res = await POST(req, {
      params: Promise.resolve({ key: "new-year-2027" }),
    });
    expect(res.status).toBe(400);
  });

  it("saves a valid reaction on an unlocked celebration letter", async () => {
    mockGetUser.mockResolvedValue({ data: { user: { id: "u-1" } } });
    const { updateFn } = mockSupabaseTables({
      writerId: "w-1",
      deliveryExists: true,
    });

    const req = new Request(
      "http://localhost:3000/api/occasions/new-year-2027/reaction",
      {
        method: "POST",
        body: JSON.stringify({ reaction: "made_me_smile" }),
      }
    );
    const res = await POST(req, {
      params: Promise.resolve({ key: "new-year-2027" }),
    });
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ ok: true, reaction: "made_me_smile" });
    expect(updateFn).toHaveBeenCalledWith(
      expect.objectContaining({
        reaction: "made_me_smile",
      })
    );
  });
});
