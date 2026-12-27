import crypto from "node:crypto";

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function getSigningSecret(): string {
  const secret = process.env.UNSUBSCRIBE_SECRET || process.env.CRON_SECRET;
  if (!secret) {
    throw new Error(
      "Missing UNSUBSCRIBE_SECRET or CRON_SECRET environment variable."
    );
  }
  return secret;
}

function signWriterId(writerId: string, secret: string): string {
  return crypto
    .createHmac("sha256", secret)
    .update(writerId)
    .digest("base64url");
}

export function createUnsubscribeToken(writerId: string): string {
  const secret = getSigningSecret();
  const sig = signWriterId(writerId, secret);
  return `${writerId}.${sig}`;
}

export function verifyUnsubscribeToken(token: string): string | null {
  if (!token || typeof token !== "string") return null;
  const parts = token.split(".");
  if (parts.length !== 2) return null;

  const [writerId, providedSig] = parts;
  if (!UUID_REGEX.test(writerId) || !providedSig) return null;

  const secret = getSigningSecret();
  const expectedSig = signWriterId(writerId, secret);

  const providedBuf = Buffer.from(providedSig, "utf8");
  const expectedBuf = Buffer.from(expectedSig, "utf8");
  if (providedBuf.length !== expectedBuf.length) {
    return null;
  }

  return crypto.timingSafeEqual(providedBuf, expectedBuf) ? writerId : null;
}

export const PRODUCTION_SITE_URL = "https://dearme.preethidurgaprasad.me";

export function getSiteUrl(): string {
  const configured = process.env.SITE_URL?.trim();
  if (configured) {
    return configured.replace(/\/+$/, "");
  }
  return process.env.NODE_ENV === "production"
    ? PRODUCTION_SITE_URL
    : "http://localhost:3000";
}

export function buildUnsubscribeUrl(writerId: string): string {
  const baseUrl = getSiteUrl();
  const token = createUnsubscribeToken(writerId);
  return `${baseUrl}/unsubscribe?token=${encodeURIComponent(token)}`;
}
