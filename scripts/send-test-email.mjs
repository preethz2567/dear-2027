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

const sendDate = new Intl.DateTimeFormat("en-CA", {
  timeZone: "Asia/Kolkata",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
}).format(new Date());

const subject = `Dear 2027 test letter (${sendDate})`;
const bodyText = [
  sendDate,
  "",
  "Dear friend,",
  "",
  "This is a local test letter from Dear 2027 to verify your Resend domain, sender address, and navy-and-white layout.",
  "",
  "With love, your past self",
].join("\n");

const html = `<!DOCTYPE html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width,initial-scale=1" />
    <title>${subject}</title>
  </head>
  <body style="margin:0;padding:0;background-color:#FFFFFF;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;color:#23395D;">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background-color:#FFFFFF;padding:32px 16px;">
      <tr>
        <td align="center">
          <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background-color:#FFFFFF;border:2px solid #23395D;padding:32px 28px;">
            <tr>
              <td style="padding-bottom:16px;border-bottom:1px solid #23395D;">
                <p style="margin:0;font-size:12px;font-weight:700;letter-spacing:0.08em;text-transform:uppercase;color:#23395D;">
                  Dear 2027 &middot; ${sendDate}
                </p>
              </td>
            </tr>
            <tr>
              <td style="padding-top:24px;">
                <p style="margin:0 0 16px 0;color:#23395D;font-size:16px;line-height:1.65;">${sendDate}</p>
                <p style="margin:0 0 16px 0;color:#23395D;font-size:16px;line-height:1.65;">Dear friend,</p>
                <p style="margin:0 0 16px 0;color:#23395D;font-size:16px;line-height:1.65;">This is a local test letter from Dear 2027 to verify your Resend domain, sender address, and navy-and-white layout.</p>
                <p style="margin:0 0 16px 0;color:#23395D;font-size:16px;line-height:1.65;">With love, your past self</p>
              </td>
            </tr>
            <tr>
              <td style="padding-top:24px;border-top:1px solid #23395D;font-size:12px;line-height:1.5;color:#23395D;">
                <p style="margin:0;">
                  Test email footer &middot;
                  <a href="${siteUrl}" style="color:#23395D;font-weight:700;text-decoration:underline;">Dear 2027</a>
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
    text: bodyText,
    headers: {
      "List-Unsubscribe": `<${siteUrl}/unsubscribe>`,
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
