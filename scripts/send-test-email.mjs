import fs from "node:fs";
import path from "node:path";
import { Resend } from "resend";

if (process.env.NODE_ENV === "production") {
  console.error("This command can only be run in local development.");
  process.exit(1);
}

const envLocalPath = path.resolve(".env.local");
if (fs.existsSync(envLocalPath) && typeof process.loadEnvFile === "function") {
  process.loadEnvFile(envLocalPath);
}

const toAddress = (process.argv[2] || process.env.TEST_EMAIL || "").trim();
if (!toAddress || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(toAddress)) {
  console.error("Usage: npm run test:email -- your@email.com");
  process.exit(1);
}

const apiKey = process.env.RESEND_API_KEY;
if (!apiKey) {
  console.error("Missing RESEND_API_KEY in environment.");
  process.exit(1);
}

const siteUrl = (
  process.env.SITE_URL?.trim() || "https://dearme.preethidurgaprasad.me"
).replace(/\/+$/, "");

const now = new Date();
const sendDateIso = new Intl.DateTimeFormat("en-CA", {
  timeZone: "Asia/Kolkata",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
}).format(now);

const formattedDate = new Date(`${sendDateIso}T00:00:00Z`).toLocaleDateString(
  "en-GB",
  { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }
);

const subject = `Dear 2027 test letter (${formattedDate})`;
const bodyText = [
  "Dear friend,",
  "",
  "This is a local test letter from Dear 2027 to verify your Resend domain, sender address, and navy-and-ivory letter layout.",
  "",
  "With love, your past self",
].join("\n");

const tapeUrl = `${siteUrl}/stickers/gingham-tape.png`;
const avatarUrl = `${siteUrl}/avatars/img1.jpeg`;
const openUrl = `${siteUrl}/write`;
const unsubscribeUrl = `${siteUrl}/unsubscribe`;

const html = `<!DOCTYPE html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width,initial-scale=1" />
    <meta name="color-scheme" content="light" />
    <meta name="supported-color-schemes" content="light" />
    <title>${subject}</title>
  </head>
  <body style="margin:0;padding:0;background-color:#FFFFFF;color:#1E1B18;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Arial,sans-serif;">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background-color:#FFFFFF;">
      <tr>
        <td align="center" style="padding:20px 12px 36px 12px;background-color:#FFFFFF;">
          <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:540px;border-collapse:collapse;">
            <tr>
              <td align="center" style="padding:0;margin:0;line-height:0;font-size:0;mso-line-height-rule:exactly;">
                <img src="${tapeUrl}" alt="Pale blue gingham tape" width="144" height="39" style="display:block;margin:0 auto;vertical-align:bottom;width:144px;height:auto;border:0;color:#23395D;font-size:12px;line-height:16px;font-weight:700;" />
              </td>
            </tr>
            <tr>
              <td style="background-color:#FFFAF0;border:3px solid #23395D;padding:24px 22px 28px 22px;">
                <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
                  <tr>
                    <td align="left" valign="top" style="padding-right:12px;">
                      <p style="margin:0 0 6px 0;font-size:12px;font-weight:800;letter-spacing:0.04em;color:#E4483A;">
                        ${formattedDate}
                      </p>
                      <h1 style="margin:0 0 18px 0;font-size:20px;line-height:1.3;font-weight:800;color:#23395D;">
                        ${subject}
                      </h1>
                    </td>
                    <td align="right" valign="top" style="width:76px;">
                      <table role="presentation" cellpadding="0" cellspacing="0" style="border:2px dashed #E4483A;background-color:#FFFAF0;padding:4px;">
                        <tr>
                          <td style="background-color:#FFFAF0;">
                            <img src="${avatarUrl}" alt="Your avatar stamp" width="58" height="58" style="display:block;width:58px;height:58px;border:0;color:#23395D;font-size:11px;font-weight:700;" />
                          </td>
                        </tr>
                      </table>
                    </td>
                  </tr>
                </table>

                <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
                  <tr>
                    <td style="padding-top:6px;">
                      <p style="margin:0 0 16px 0;font-family:'Segoe Script','Bradley Hand','Comic Sans MS',cursive;font-size:22px;line-height:1.4;color:#23395D;">Dear friend,</p>
                      <p style="margin:0 0 16px 0;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Arial,sans-serif;font-size:16px;line-height:1.65;color:#1E1B18;">This is a local test letter from Dear 2027 to verify your Resend domain, sender address, and navy-and-ivory letter layout.</p>
                      <p style="margin:0 0 16px 0;font-family:'Segoe Script','Bradley Hand','Comic Sans MS',cursive;font-size:22px;line-height:1.4;color:#23395D;">With love, your past self</p>
                    </td>
                  </tr>
                </table>

                <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
                  <tr>
                    <td align="center" style="padding:14px 0 6px 0;">
                      <a href="${openUrl}" style="display:inline-block;background-color:#23395D;color:#FFFAF0;border:2px solid #23395D;border-radius:10px;padding:12px 24px;font-size:15px;font-weight:800;text-decoration:none;">
                        Open in Dear 2027
                      </a>
                    </td>
                  </tr>
                </table>
              </td>
            </tr>
            <tr>
              <td align="center" style="padding:16px 12px 0 12px;background-color:#FFFFFF;">
                <p style="margin:0;font-size:12px;line-height:1.5;color:#23395D;">
                  Sent by Dear 2027 &middot;
                  <a href="${unsubscribeUrl}" style="color:#23395D;font-weight:700;text-decoration:underline;">Unsubscribe or manage your data</a>
                </p>
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>
  </body>
</html>`;

async function main() {
  const resend = new Resend(apiKey);
  const { data, error } = await resend.emails.send({
    from: "Dear 2027 <letters@mail.preethidurgaprasad.me>",
    to: [toAddress],
    subject,
    html,
    text: `${subject}\n\n${bodyText}\n\nOpen in Dear 2027: ${openUrl}\n---\nUnsubscribe: ${unsubscribeUrl}`,
    headers: {
      "List-Unsubscribe": `<${unsubscribeUrl}>`,
    },
  });

  if (error || !data?.id) {
    console.error("Failed to send test email:", error?.message || "Unknown error");
    process.exit(1);
  }

  console.log(`Test email sent to ${toAddress} (id: ${data.id})`);
}

main().catch((err) => {
  console.error("Test email error:", err instanceof Error ? err.message : "Unknown error");
  process.exit(1);
});
