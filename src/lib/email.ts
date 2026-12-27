import { Resend } from "resend";
import { buildUnsubscribeUrl } from "./unsubscribe";

export const SENDER_EMAIL = "Dear 2027 <letters@mail.preethidurgaprasad.me>";

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

export function renderLetterEmail(params: {
  subject: string;
  body: string;
  sendDate: string;
  unsubscribeUrl: string;
}): { html: string; text: string } {
  const paragraphsHtml = params.body
    .split(/\r?\n\r?\n/)
    .map((block) => block.trim())
    .filter(Boolean)
    .map((block) => {
      const linesHtml = block
        .split(/\r?\n/)
        .map((line) => escapeHtml(line.trim()))
        .join("<br />");
      return `<p style="margin:0 0 16px 0;color:#23395D;font-size:16px;line-height:1.65;">${linesHtml}</p>`;
    })
    .join("");

  const html = `<!DOCTYPE html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width,initial-scale=1" />
    <title>${escapeHtml(params.subject)}</title>
  </head>
  <body style="margin:0;padding:0;background-color:#FFFFFF;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;color:#23395D;">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background-color:#FFFFFF;padding:32px 16px;">
      <tr>
        <td align="center">
          <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background-color:#FFFFFF;border:2px solid #23395D;padding:32px 28px;">
            <tr>
              <td style="padding-bottom:16px;border-bottom:1px solid #23395D;">
                <p style="margin:0;font-size:12px;font-weight:700;letter-spacing:0.08em;text-transform:uppercase;color:#23395D;">
                  Dear 2027 &middot; ${escapeHtml(params.sendDate)}
                </p>
              </td>
            </tr>
            <tr>
              <td style="padding-top:24px;">
                ${paragraphsHtml}
              </td>
            </tr>
            <tr>
              <td style="padding-top:24px;border-top:1px solid #23395D;font-size:12px;line-height:1.5;color:#23395D;">
                <p style="margin:0;">
                  You received this letter because you scheduled it on Dear 2027.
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
    `Dear 2027 (${params.sendDate})`,
    "",
    params.body,
    "",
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
  idempotencyKey: string;
}): Promise<{ ok: true; id: string } | { ok: false; error: string }> {
  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) {
    return { ok: false, error: "Missing RESEND_API_KEY environment variable." };
  }

  const unsubscribeUrl = buildUnsubscribeUrl(params.writerId);
  const { html, text } = renderLetterEmail({
    subject: params.subject,
    body: params.body,
    sendDate: params.sendDate,
    unsubscribeUrl,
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
