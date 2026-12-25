import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const { mockGetUser, mockDeleteEq } = vi.hoisted(() => ({
  mockGetUser: vi.fn(),
  mockDeleteEq: vi.fn(),
}));

vi.mock("@/lib/supabase/server", () => ({
  createSupabaseServerClient: vi.fn(async () => ({
    auth: {
      getUser: mockGetUser,
    },
  })),
}));

vi.mock("@/lib/supabase", () => ({
  getSupabaseServerClient: vi.fn(() => ({
    from: () => ({
      delete: () => ({
        eq: mockDeleteEq,
      }),
    }),
  })),
}));

import { POST } from "@/app/api/dev/reset/route";

describe("POST /api/dev/reset", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("returns 404 outside development", async () => {
    vi.stubEnv("NODE_ENV", "production");
    const res = await POST();
    expect(res.status).toBe(404);
  });

  it("returns 401 when unauthenticated in development", async () => {
    vi.stubEnv("NODE_ENV", "development");
    mockGetUser.mockResolvedValue({ data: { user: null }, error: null });
    const res = await POST();
    expect(res.status).toBe(401);
  });

  it("deletes only the signed-in user's writer record in development", async () => {
    vi.stubEnv("NODE_ENV", "development");
    mockGetUser.mockResolvedValue({
      data: { user: { id: "user-123" } },
      error: null,
    });
    mockDeleteEq.mockResolvedValue({ error: null });

    const res = await POST();
    expect(res.status).toBe(200);
    expect(mockDeleteEq).toHaveBeenCalledWith("user_id", "user-123");
  });
});
