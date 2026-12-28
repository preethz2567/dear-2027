import { Resend } from "resend";
import { getAvatarSrc, type AvatarFile } from "./avatars";
import { CREATOR_EMAIL, CREATOR_MAILTO, MASCOT_NAME } from "./constants";
import { detectBackupLanguage, stripLeadingDateLine } from "./gemini";
import type { PompomOccasion } from "./occasions";
import { buildUnsubscribeUrl, getSiteUrl } from "./unsubscribe";

export const SENDER_EMAIL = "Dear 2027 <letters@mail.preethidurgaprasad.me>";
export const WELCOME_EMAIL_SUBJECT = "Past you and future you just met";
export const SCHEDULED_EMAIL_SUBJECT = `${MASCOT_NAME} has a letter for you`;

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

export function formatEmailDate(isoDate: string): string {
  const date = new Date(`${isoDate}T00:00:00Z`);
  if (Number.isNaN(date.getTime())) {
    return isoDate;
  }
  return date.toLocaleDateString("en-GB", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  });
}

function isHandwrittenEmailLine(
  line: string,
  index: number,
  lastNonEmptyIndex: number
): boolean {
  const trimmed = line.trim().toLowerCase();
  return (
    index === lastNonEmptyIndex ||
    trimmed.startsWith("dear ") ||
    trimmed.startsWith("hey ") ||
    trimmed.startsWith("hi ") ||
    trimmed.startsWith("dei ") ||
    trimmed.startsWith("with love")
  );
}

function buildEmailTeaserBody(rawBody: string): string {
  const cleaned = stripLeadingDateLine(rawBody);
  if (cleaned.includes("14416")) {
    return cleaned;
  }

  const blocks = cleaned
    .split(/\r?\n\r?\n/)
    .map((block) => block.trim())
    .filter(Boolean);

  if (blocks.length === 0) return "";
  if (blocks.length === 1) return blocks[0];

  const firstLines = blocks[0]
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
  const firstIsGreeting =
    firstLines.length === 1 && firstLines[0].length <= 45;

  if (firstIsGreeting && blocks.length >= 2) {
    const teaser = blocks[1].replace(/\.+$/, "");
    return `${blocks[0]}\n\n${teaser}...`;
  }

  return `${blocks[0].replace(/\.+$/, "")}...`;
}

function renderLetterBodyHtml(rawBody: string): {
  cleanedBody: string;
  bodyHtml: string;
} {
  const cleanedBody = stripLeadingDateLine(rawBody);
  const blocks = cleanedBody
    .split(/\r?\n\r?\n/)
    .map((block) => block.trim())
    .filter(Boolean);

  const lastBlockIndex = blocks.length - 1;

  const bodyHtml = blocks
    .map((block, blockIndex) => {
      const lines = block
        .split(/\r?\n/)
        .map((l) => l.trim())
        .filter(Boolean);

      const isGreetingOrSignOff =
        (blockIndex === 0 &&
          lines.length === 1 &&
          isHandwrittenEmailLine(lines[0], 0, -1)) ||
        (blockIndex === lastBlockIndex && lines.length <= 2);

      const linesHtml = lines.map((line) => escapeHtml(line)).join("<br />");

      if (isGreetingOrSignOff) {
        return `<p style="margin:0 0 16px 0;font-family:'Segoe Script','Bradley Hand','Comic Sans MS',cursive;font-size:22px;line-height:1.4;color:#23395D;">${linesHtml}</p>`;
      }

      return `<p style="margin:0 0 16px 0;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Arial,sans-serif;font-size:16px;line-height:1.65;color:#1E1B18;">${linesHtml}</p>`;
    })
    .join("");

  return { cleanedBody, bodyHtml };
}

function renderAvatarStampCell(avatarUrl: string | null): string {
  return avatarUrl
    ? `<td align="right" valign="top" style="width:76px;">
        <table role="presentation" cellpadding="0" cellspacing="0" style="border:2px dashed #E4483A;background-color:#FFFAF0;padding:4px;">
          <tr>
            <td style="background-color:#FFFAF0;">
              <img src="${escapeHtml(avatarUrl)}" alt="Your avatar stamp" width="58" height="58" style="display:block;width:58px;height:58px;border:0;color:#23395D;font-size:11px;font-weight:700;" />
            </td>
          </tr>
        </table>
      </td>`
    : `<td align="right" valign="top" style="width:1px;"></td>`;
}

function wrapEmailShell(params: {
  title: string;
  tapeUrl: string;
  cardContentHtml: string;
  unsubscribeUrl: string;
}): string {
  return `<!DOCTYPE html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width,initial-scale=1" />
    <meta name="color-scheme" content="light" />
    <meta name="supported-color-schemes" content="light" />
    <title>${escapeHtml(params.title)}</title>
  </head>
  <body style="margin:0;padding:0;background-color:#FFFFFF;color:#1E1B18;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Arial,sans-serif;">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background-color:#FFFFFF;">
      <tr>
        <td align="center" style="padding:20px 12px 36px 12px;background-color:#FFFFFF;">
          <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:540px;border-collapse:collapse;">
            <!-- Gingham tape sitting flush on the card's top edge -->
            <tr>
              <td align="center" style="padding:0;margin:0;line-height:0;font-size:0;mso-line-height-rule:exactly;">
                <img src="${escapeHtml(params.tapeUrl)}" alt="Pale blue gingham tape" width="144" height="39" style="display:block;margin:0 auto;vertical-align:bottom;width:144px;height:auto;border:0;color:#23395D;font-size:12px;line-height:16px;font-weight:700;" />
              </td>
            </tr>
            <!-- Navy outline card with ivory letter paper -->
            <tr>
              <td style="background-color:#FFFAF0;border:3px solid #23395D;padding:24px 22px 28px 22px;">
                ${params.cardContentHtml}
              </td>
            </tr>
            <!-- Footer links below -->
            <tr>
              <td align="center" style="padding:16px 12px 0 12px;background-color:#FFFFFF;">
                <p style="margin:0 0 6px 0;font-size:12px;line-height:1.5;color:#23395D;">
                  Sent by Dear 2027 &middot;
                  <a href="${escapeHtml(params.unsubscribeUrl)}" style="color:#23395D;font-weight:700;text-decoration:underline;">Unsubscribe or manage your data</a>
                </p>
                <p style="margin:0;font-size:12px;line-height:1.5;color:#23395D;">
                  Something not working?
                  <a href="${escapeHtml(CREATOR_MAILTO)}" style="color:#23395D;font-weight:700;text-decoration:underline;">Write to the creator</a>
                </p>
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>
  </body>
</html>`;
}

function buildPompomWelcomeIntro(name: string, note: string): string {
  const lang = detectBackupLanguage(note);
  switch (lang) {
    case "tanglish":
      return `Hi ${name}, naan ${MASCOT_NAME}! 2027 full-aa un letters-a naan thookkitu vara poren. Idho past you kitta irundhu unga first preview letter.`;
    case "hinglish":
      return `Hi ${name}, main ${MASCOT_NAME} hoon! 2027 bhar tumhare letters main hi pahunchaunga. Yeh raha tumhara pehla preview letter.`;
    case "tamil":
      return `வணக்கம் ${name}, நான் ${MASCOT_NAME}! 2027 முழுவதும் உங்கள் கடிதங்களை நான் கொண்டு வருவேன். இதோ உங்கள் முதல் முன்னோட்டக் கடிதம்.`;
    case "hindi":
      return `नमस्ते ${name}, मैं ${MASCOT_NAME} हूँ! 2027 भर मैं आपकी चिट्ठियाँ पहुँचाऊँगा। यह रही आपकी पहली प्रीव्यू चिट्ठी।`;
    default:
      return `Hi ${name}, I'm ${MASCOT_NAME}, and I'll travel with you all year carrying your letters. Here is your first preview letter from past you.`;
  }
}

export function renderWelcomeEmail(params: {
  name: string;
  note: string;
  previewSubject: string | null;
  previewBody: string | null;
  previewSendDate: string;
  resultUrl: string;
  unsubscribeUrl: string;
  siteUrl: string;
  avatarFile?: AvatarFile | null;
}): { html: string; text: string } {
  const tapeUrl = `${params.siteUrl}/stickers/gingham-tape.png`;
  const avatarUrl = params.avatarFile
    ? `${params.siteUrl}${getAvatarSrc(params.avatarFile)}`
    : null;
  const intro = buildPompomWelcomeIntro(params.name, params.note);

  const hasPreview = Boolean(
    params.previewSubject?.trim() && params.previewBody?.trim()
  );
  const previewContent = hasPreview
    ? renderLetterBodyHtml(buildEmailTeaserBody(params.previewBody!))
    : null;

  const previewSectionHtml =
    hasPreview && previewContent
      ? `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin-top:16px;border:2px dashed #23395D;background-color:#FFFFFF;">
          <tr>
            <td style="padding:18px 18px 14px 18px;">
              <p style="margin:0 0 6px 0;font-size:11px;font-weight:800;letter-spacing:0.05em;text-transform:uppercase;color:#E4483A;">
                Welcome kickoff preview
              </p>
              <h2 style="margin:0 0 14px 0;font-size:18px;line-height:1.3;font-weight:800;color:#23395D;">
                ${escapeHtml(params.previewSubject!)}
              </h2>
              ${previewContent.bodyHtml}
            </td>
          </tr>
        </table>`
      : `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin-top:16px;border:2px dashed #23395D;background-color:#FFFFFF;">
          <tr>
            <td style="padding:18px;">
              <p style="margin:0;font-size:15px;line-height:1.6;color:#1E1B18;">
                ${escapeHtml(MASCOT_NAME)} is still putting the finishing touches on your first preview letter. Open your result page anytime to check on it.
              </p>
            </td>
          </tr>
        </table>`;

  const cardContentHtml = `
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
      <tr>
        <td align="left" valign="top" style="padding-right:12px;">
          <p style="margin:0 0 6px 0;font-size:12px;font-weight:800;letter-spacing:0.04em;text-transform:uppercase;color:#E4483A;">
            Welcome to Dear 2027
          </p>
          <h1 style="margin:0 0 12px 0;font-size:22px;line-height:1.3;font-weight:800;color:#23395D;">
            ${escapeHtml(WELCOME_EMAIL_SUBJECT)}
          </h1>
          <p style="margin:0;font-size:15px;line-height:1.6;color:#1E1B18;">
            ${escapeHtml(intro)}
          </p>
        </td>
        ${renderAvatarStampCell(avatarUrl)}
      </tr>
    </table>

    ${previewSectionHtml}

    <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
      <tr>
        <td align="center" style="padding:20px 0 4px 0;">
          <a href="${escapeHtml(params.resultUrl)}" style="display:inline-block;background-color:#23395D;color:#FFFAF0;border:2px solid #23395D;border-radius:10px;padding:12px 24px;font-size:15px;font-weight:800;text-decoration:none;">
            Open your letter
          </a>
        </td>
      </tr>
    </table>`;

  const html = wrapEmailShell({
    title: WELCOME_EMAIL_SUBJECT,
    tapeUrl,
    cardContentHtml,
    unsubscribeUrl: params.unsubscribeUrl,
  });

  const text = [
    WELCOME_EMAIL_SUBJECT,
    "",
    intro,
    "",
    ...(hasPreview && previewContent
      ? [
          `Welcome kickoff preview: ${params.previewSubject}`,
          "",
          previewContent.cleanedBody,
        ]
      : [
          `${MASCOT_NAME} is still putting the finishing touches on your first preview letter.`,
        ]),
    "",
    `Open your letter: ${params.resultUrl}`,
    "---",
    `Unsubscribe or delete your data: ${params.unsubscribeUrl}`,
    `Something not working? Write to the creator: ${CREATOR_MAILTO}`,
  ].join("\n");

  return { html, text };
}

export function renderLetterEmail(params: {
  subject: string;
  body: string;
  sendDate: string;
  letterNumber?: number;
  totalLetters?: number;
  openUrl: string;
  unsubscribeUrl: string;
  siteUrl: string;
  avatarFile?: AvatarFile | null;
}): { html: string; text: string } {
  const formattedDate = formatEmailDate(params.sendDate);
  const tapeUrl = `${params.siteUrl}/stickers/gingham-tape.png`;
  const avatarUrl = params.avatarFile
    ? `${params.siteUrl}${getAvatarSrc(params.avatarFile)}`
    : null;

  const { cleanedBody, bodyHtml } = renderLetterBodyHtml(
    buildEmailTeaserBody(params.body)
  );

  const hasCount =
    typeof params.letterNumber === "number" &&
    typeof params.totalLetters === "number" &&
    params.totalLetters > 0;

  const letterStampLabel = hasCount
    ? `Letter ${params.letterNumber} of ${params.totalLetters}`
    : null;

  const isLastLetter =
    hasCount && params.letterNumber === params.totalLetters;

  const stampBadgeHtml = letterStampLabel
    ? `<span style="display:inline-block;margin:0 0 8px 0;border:2px dashed #E4483A;background-color:#FFFFFF;padding:3px 9px;font-size:11px;font-weight:800;letter-spacing:0.04em;text-transform:uppercase;color:#23395D;">${escapeHtml(letterStampLabel)}</span>`
    : "";

  const pompomGoodbyeLine = isLastLetter
    ? `This was your final letter for 2027. ${MASCOT_NAME} loved carrying your words through the year. Wishing you a bright road ahead!`
    : null;

  const pompomGoodbyeHtml = pompomGoodbyeLine
    ? `<p style="margin:14px 0 4px 0;border-top:1px dashed #23395D;padding-top:12px;font-size:13px;line-height:1.55;font-weight:700;color:#23395D;">${escapeHtml(pompomGoodbyeLine)}</p>`
    : "";

  const cardContentHtml = `
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
      <tr>
        <td align="left" valign="top" style="padding-right:12px;">
          ${stampBadgeHtml}
          <p style="margin:0 0 6px 0;font-size:12px;font-weight:800;letter-spacing:0.04em;color:#E4483A;">
            ${escapeHtml(formattedDate)}
          </p>
          <h1 style="margin:0 0 18px 0;font-size:20px;line-height:1.3;font-weight:800;color:#23395D;">
            ${escapeHtml(params.subject)}
          </h1>
        </td>
        ${renderAvatarStampCell(avatarUrl)}
      </tr>
    </table>

    <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
      <tr>
        <td style="padding-top:6px;">
          ${bodyHtml}
          ${pompomGoodbyeHtml}
        </td>
      </tr>
    </table>

    <!-- Open in Dear 2027 button -->
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
      <tr>
        <td align="center" style="padding:14px 0 6px 0;">
          <a href="${escapeHtml(params.openUrl)}" style="display:inline-block;background-color:#23395D;color:#FFFAF0;border:2px solid #23395D;border-radius:10px;padding:12px 24px;font-size:15px;font-weight:800;text-decoration:none;">
            Open your letter
          </a>
        </td>
      </tr>
    </table>`;

  const html = wrapEmailShell({
    title: SCHEDULED_EMAIL_SUBJECT,
    tapeUrl,
    cardContentHtml,
    unsubscribeUrl: params.unsubscribeUrl,
  });

  const text = [
    `Dear 2027 | ${formattedDate}${letterStampLabel ? ` | ${letterStampLabel}` : ""}`,
    params.subject,
    "",
    cleanedBody,
    ...(pompomGoodbyeLine ? ["", pompomGoodbyeLine] : []),
    "",
    `Open your letter: ${params.openUrl}`,
    "---",
    `Unsubscribe or delete your data: ${params.unsubscribeUrl}`,
    `Something not working? Write to the creator: ${CREATOR_MAILTO}`,
  ].join("\n");

  return { html, text };
}

export function renderPompomOccasionEmail(params: {
  name: string;
  occasion: PompomOccasion;
  scheduleUrl: string;
  occasionUrl?: string;
  unsubscribeUrl: string;
  siteUrl: string;
  avatarFile?: AvatarFile | null;
}): { html: string; text: string } {
  const ctaUrl = params.occasionUrl ?? params.scheduleUrl;
  const ctaLabel = params.occasionUrl
    ? "Open in Dear 2027"
    : "View your 2027 letters";
  const formattedDate = formatEmailDate(params.occasion.date);
  const tapeUrl = `${params.siteUrl}/stickers/gingham-tape.png`;
  const avatarUrl = params.avatarFile
    ? `${params.siteUrl}${getAvatarSrc(params.avatarFile)}`
    : null;
  const rawBody = params.occasion.buildBody(params.name);
  const { cleanedBody, bodyHtml } = renderLetterBodyHtml(rawBody);

  const cardContentHtml = `
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
      <tr>
        <td align="left" valign="top" style="padding-right:12px;">
          <span style="display:inline-block;margin:0 0 8px 0;border:2px dashed #E4483A;background-color:#FFFFFF;padding:3px 9px;font-size:11px;font-weight:800;letter-spacing:0.04em;text-transform:uppercase;color:#23395D;">
            Note from ${escapeHtml(MASCOT_NAME)}
          </span>
          <p style="margin:0 0 6px 0;font-size:12px;font-weight:800;letter-spacing:0.04em;color:#E4483A;">
            ${escapeHtml(formattedDate)}
          </p>
          <h1 style="margin:0 0 18px 0;font-size:20px;line-height:1.3;font-weight:800;color:#23395D;">
            ${escapeHtml(params.occasion.title)}
          </h1>
        </td>
        ${renderAvatarStampCell(avatarUrl)}
      </tr>
    </table>

    <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
      <tr>
        <td style="padding-top:6px;">
          ${bodyHtml}
        </td>
      </tr>
    </table>

    <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
      <tr>
        <td align="center" style="padding:14px 0 6px 0;">
          <a href="${escapeHtml(ctaUrl)}" style="display:inline-block;background-color:#23395D;color:#FFFAF0;border:2px solid #23395D;border-radius:10px;padding:12px 24px;font-size:15px;font-weight:800;text-decoration:none;">
            ${escapeHtml(ctaLabel)}
          </a>
        </td>
      </tr>
    </table>`;

  const html = wrapEmailShell({
    title: params.occasion.emailSubject,
    tapeUrl,
    cardContentHtml,
    unsubscribeUrl: params.unsubscribeUrl,
  });

  const text = [
    `Dear 2027 | ${formattedDate} | Note from ${MASCOT_NAME}`,
    params.occasion.title,
    "",
    cleanedBody,
    "",
    `${ctaLabel}: ${ctaUrl}`,
    "---",
    `Unsubscribe or delete your data: ${params.unsubscribeUrl}`,
    `Something not working? Write to the creator: ${CREATOR_MAILTO}`,
  ].join("\n");

  return { html, text };
}

export async function sendPompomOccasionEmail(params: {
  to: string;
  name: string;
  occasion: PompomOccasion;
  writerId: string;
  avatarFile?: AvatarFile | null;
}): Promise<{ ok: true; id: string } | { ok: false; error: string }> {
  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) {
    return { ok: false, error: "Missing RESEND_API_KEY environment variable." };
  }

  const siteUrl = getSiteUrl();
  const scheduleUrl = `${siteUrl}/write/result/${params.writerId}`;
  const occasionUrl = `${siteUrl}/occasion/${encodeURIComponent(params.occasion.key)}`;
  const unsubscribeUrl = buildUnsubscribeUrl(params.writerId);
  const { html, text } = renderPompomOccasionEmail({
    name: params.name,
    occasion: params.occasion,
    scheduleUrl,
    occasionUrl,
    unsubscribeUrl,
    siteUrl,
    avatarFile: params.avatarFile,
  });

  try {
    const resend = new Resend(apiKey);
    const { data, error } = await resend.emails.send(
      {
        from: SENDER_EMAIL,
        to: [params.to],
        replyTo: CREATOR_EMAIL,
        subject: params.occasion.emailSubject,
        html,
        text,
        headers: {
          "List-Unsubscribe": `<${unsubscribeUrl}>`,
        },
      },
      {
        idempotencyKey: `occasion-${params.occasion.key}-${params.writerId}`,
      }
    );

    if (error || !data?.id) {
      return {
        ok: false,
        error: error?.message || "Resend failed to send occasion email.",
      };
    }

    return { ok: true, id: data.id };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : "Unknown Resend error.",
    };
  }
}

export async function sendWelcomeEmail(params: {
  to: string;
  name: string;
  note: string;
  previewSubject: string | null;
  previewBody: string | null;
  previewSendDate: string;
  writerId: string;
  avatarFile?: AvatarFile | null;
}): Promise<{ ok: true; id: string } | { ok: false; error: string }> {
  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) {
    return { ok: false, error: "Missing RESEND_API_KEY environment variable." };
  }

  const siteUrl = getSiteUrl();
  const resultUrl = `${siteUrl}/write/result/${params.writerId}`;
  const unsubscribeUrl = buildUnsubscribeUrl(params.writerId);
  const { html, text } = renderWelcomeEmail({
    name: params.name,
    note: params.note,
    previewSubject: params.previewSubject,
    previewBody: params.previewBody,
    previewSendDate: params.previewSendDate,
    resultUrl,
    unsubscribeUrl,
    siteUrl,
    avatarFile: params.avatarFile,
  });

  try {
    const resend = new Resend(apiKey);
    const { data, error } = await resend.emails.send(
      {
        from: SENDER_EMAIL,
        to: [params.to],
        replyTo: CREATOR_EMAIL,
        subject: WELCOME_EMAIL_SUBJECT,
        html,
        text,
        headers: {
          "List-Unsubscribe": `<${unsubscribeUrl}>`,
        },
      },
      {
        idempotencyKey: `welcome-${params.writerId}`,
      }
    );

    if (error || !data?.id) {
      return {
        ok: false,
        error: error?.message || "Resend failed to send welcome email.",
      };
    }

    return { ok: true, id: data.id };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : "Unknown Resend error.",
    };
  }
}

export async function sendLetterEmail(params: {
  to: string;
  subject: string;
  body: string;
  sendDate: string;
  letterNumber?: number;
  totalLetters?: number;
  writerId: string;
  letterId: string;
  avatarFile?: AvatarFile | null;
  idempotencyKey: string;
}): Promise<{ ok: true; id: string } | { ok: false; error: string }> {
  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) {
    return { ok: false, error: "Missing RESEND_API_KEY environment variable." };
  }

  const siteUrl = getSiteUrl();
  const openUrl = `${siteUrl}/letter/${params.letterId}`;
  const unsubscribeUrl = buildUnsubscribeUrl(params.writerId);
  const { html, text } = renderLetterEmail({
    subject: params.subject,
    body: params.body,
    sendDate: params.sendDate,
    letterNumber: params.letterNumber,
    totalLetters: params.totalLetters,
    openUrl,
    unsubscribeUrl,
    siteUrl,
    avatarFile: params.avatarFile,
  });

  try {
    const resend = new Resend(apiKey);
    const { data, error } = await resend.emails.send(
      {
        from: SENDER_EMAIL,
        to: [params.to],
        replyTo: CREATOR_EMAIL,
        subject: SCHEDULED_EMAIL_SUBJECT,
        html,
        text,
        headers: {
          "List-Unsubscribe": `<${unsubscribeUrl}>`,
        },
      },
      {
        idempotencyKey: params.idempotencyKey,
      }
    );

    if (error || !data?.id) {
      return {
        ok: false,
        error: error?.message || "Resend failed to send email.",
      };
    }

    return { ok: true, id: data.id };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : "Unknown Resend error.",
    };
  }
}
