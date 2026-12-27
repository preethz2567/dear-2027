import crypto from "node:crypto";
import { describe, expect, it } from "vitest";
import { createNoncePair, resolveSafeNextPath } from "@/lib/google-auth";

describe("google-auth helpers", () => {
  it("creates a random nonce and its lowercase SHA-256 hex digest", async () => {
    const pair1 = await createNoncePair();
    const pair2 = await createNoncePair();

    expect(pair1.rawNonce).toMatch(/^[0-9a-f]{64}$/);
    expect(pair1.hashedNonce).toMatch(/^[0-9a-f]{64}$/);
    expect(pair1.rawNonce).not.toBe(pair2.rawNonce);

    const expectedHash = crypto
      .createHash("sha256")
      .update(pair1.rawNonce)
      .digest("hex");
    expect(pair1.hashedNonce).toBe(expectedHash);
  });

  it("preserves safe internal next paths and rejects external or protocol-relative paths", () => {
    expect(resolveSafeNextPath("/letter/123")).toBe("/letter/123");
    expect(resolveSafeNextPath("/write/result/abc")).toBe("/write/result/abc");
    expect(resolveSafeNextPath(undefined)).toBe("/write");
    expect(resolveSafeNextPath("https://evil.example")).toBe("/write");
    expect(resolveSafeNextPath("//evil.example")).toBe("/write");
  });
});
