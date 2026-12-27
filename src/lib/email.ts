import { Resend } from "resend";
import { getAvatarSrc, type AvatarFile } from "./avatars";
import { stripLeadingDateLine } from "./gemini";
import { buildUnsubscribeUrl, getSiteUrl } from "./unsubscribe";

export const SENDER_EMAIL = "Dear 2027 <letters@mail.preethidurgaprasad.me>";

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

export function renderLetterEmail(params: {
  subject: string;
  body: string;
  sendDate: string;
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

  const cleanedBody = stripLeadingDateLine(params.body);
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

  const avatarStampCell = avatarUrl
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

  const html = `<!DOCTYPE html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width,initial-scale=1" />
    <meta name="color-scheme" content="light" />
    <meta name="supported-color-schemes" content="light" />
    <title>${escapeHtml(params.subject)}</title>
  </head>
  <body style="margin:0;padding:0;background-color:#FFFFFF;color:#1E1B18;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Arial,sans-serif;">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background-color:#FFFFFF;">
      <tr>
        <td align="center" style="padding:20px 12px 36px 12px;background-color:#FFFFFF;">
          <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:540px;border-collapse:collapse;">
            <!-- Gingham tape sitting flush on the card's top edge -->
            <tr>
              <td align="center" style="padding:0;margin:0;line-height:0;font-size:0;mso-line-height-rule:exactly;">
                <img src="${escapeHtml(tapeUrl)}" alt="Pale blue gingham tape" width="144" height="39" style="display:block;margin:0 auto;vertical-align:bottom;width:144px;height:auto;border:0;color:#23395D;font-size:12px;line-height:16px;font-weight:700;" />
              </td>
            </tr>
            <!-- Navy outline card with ivory letter paper -->
            <tr>
              <td style="background-color:#FFFAF0;border:3px solid #23395D;padding:24px 22px 28px 22px;">
                <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
                  <tr>
                    <td align="left" valign="top" style="padding-right:12px;">
                      <p style="margin:0 0 6px 0;font-size:12px;font-weight:800;letter-spacing:0.04em;color:#E4483A;">
                        ${escapeHtml(formattedDate)}
                      </p>
                      <h1 style="margin:0 0 18px 0;font-size:20px;line-height:1.3;font-weight:800;color:#23395D;">
                        ${escapeHtml(params.subject)}
                      </h1>
                    </td>
                    ${avatarStampCell}
                  </tr>
                </table>

                <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
                  <tr>
                    <td style="padding-top:6px;">
                      ${bodyHtml}
                    </td>
                  </tr>
                </table>

                <!-- Open in Dear 2027 button -->
                <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
                  <tr>
                    <td align="center" style="padding:14px 0 6px 0;">
                      <a href="${escapeHtml(params.openUrl)}" style="display:inline-block;background-color:#23395D;color:#FFFAF0;border:2px solid #23395D;border-radius:10px;padding:12px 24px;font-size:15px;font-weight:800;text-decoration:none;">
                        Open in Dear 2027
                      </a>
                    </td>
                  </tr>
                </table>
              </td>
            </tr>
            <!-- Small unsubscribe link below -->
            <tr>
              <td align="center" style="padding:16px 12px 0 12px;background-color:#FFFFFF;">
                <p style="margin:0;font-size:12px;line-height:1.5;color:#23395D;">
                  Sent by Dear 2027 &middot;
                  <a href="${escapeHtml(params.unsubscribeUrl)}" style="color:#23395D;font-weight:700;text-decoration:underline;">Unsubscribe or manage your data</a>
                </p>
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>
  </body>
</html>`;

  const text = [
    `Dear 2027 — ${formattedDate}`,
    params.subject,
    "",
    cleanedBody,
    "",
    `Open in Dear 2027: ${params.openUrl}`,
    "---",
    `Unsubscribe or delete your data: ${params.unsubscribeUrl}`,
  ].join("\n");

  return { html, text };
}

export async function sendLetterEmail(params: {
  to: string;
  subject: string;
  body: string;
  sendDate: string;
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
        subject: params.subject,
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
