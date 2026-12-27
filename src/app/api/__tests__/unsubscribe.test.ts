import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const { mockUpdateEq, mockDeleteEq } = vi.hoisted(() => ({
  mockUpdateEq: vi.fn(),
  mockDeleteEq: vi.fn(),
}));

vi.mock("@/lib/supabase", () => ({
  getSupabaseServerClient: vi.fn(() => ({
    from: () => ({
      update: (values: Record<string, unknown>) => ({
        eq: (col: string, val: string) => mockUpdateEq(values, col, val),
      }),
      delete: () => ({
        eq: (col: string, val: string) => mockDeleteEq(col, val),
      }),
    }),
  })),
}));

import { POST } from "@/app/api/unsubscribe/route";
import {
  buildUnsubscribeUrl,
  createUnsubscribeToken,
  getSiteUrl,
  PRODUCTION_SITE_URL,
  verifyUnsubscribeToken,
} from "@/lib/unsubscribe";

describe("unsubscribe tokens and POST /api/unsubscribe", () => {
  const writerId = "11111111-1111-4111-8111-111111111111";

  beforeEach(() => {
    vi.clearAllMocks();
    vi.stubEnv("UNSUBSCRIBE_SECRET", "test-unsub-secret-123456");
  });

  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("verifies valid tokens and rejects tampered tokens", () => {
    const token = createUnsubscribeToken(writerId);
    expect(verifyUnsubscribeToken(token)).toBe(writerId);
    expect(verifyUnsubscribeToken(`${token}x`)).toBeNull();
    expect(verifyUnsubscribeToken("not-a-token")).toBeNull();
  });

  it("returns 400 for invalid token", async () => {
    const req = new Request("http://localhost:3000/api/unsubscribe", {
      method: "POST",
      body: JSON.stringify({ token: "bad.token", action: "unsubscribe" }),
    });
    const res = await POST(req);
    expect(res.status).toBe(400);
  });

  it("sets unsubscribed_at when action is unsubscribe", async () => {
    mockUpdateEq.mockResolvedValue({ error: null });
    const token = createUnsubscribeToken(writerId);

    const req = new Request("http://localhost:3000/api/unsubscribe", {
      method: "POST",
      body: JSON.stringify({ token, action: "unsubscribe" }),
    });
    const res = await POST(req);
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ status: "unsubscribed" });
    expect(mockUpdateEq).toHaveBeenCalledWith(
      expect.objectContaining({ unsubscribed_at: expect.any(String) }),
      "id",
      writerId
    );
  });

  it("deletes writer when action is delete", async () => {
    mockDeleteEq.mockResolvedValue({ error: null });
    const token = createUnsubscribeToken(writerId);

    const req = new Request("http://localhost:3000/api/unsubscribe", {
      method: "POST",
      body: JSON.stringify({ token, action: "delete" }),
    });
    const res = await POST(req);
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ status: "deleted" });
    expect(mockDeleteEq).toHaveBeenCalledWith("id", writerId);
  });

  it("uses SITE_URL for email links and never falls back to localhost in production", () => {
    vi.stubEnv("NODE_ENV", "production");
    vi.stubEnv("SITE_URL", "");
    expect(getSiteUrl()).toBe(PRODUCTION_SITE_URL);
    expect(buildUnsubscribeUrl(writerId)).toMatch(
      /^https:\/\/dearme\.preethidurgaprasad\.me\/unsubscribe\?token=/
    );

    vi.stubEnv("SITE_URL", "https://custom.example.com/");
    expect(getSiteUrl()).toBe("https://custom.example.com");
    expect(buildUnsubscribeUrl(writerId)).toMatch(
      /^https:\/\/custom\.example\.com\/unsubscribe\?token=/
    );
  });
});
