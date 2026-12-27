import { describe, expect, it } from "vitest";
import { CREATOR_MAILTO } from "@/lib/constants";
import {
  formatEmailDate,
  renderLetterEmail,
  renderWelcomeEmail,
} from "@/lib/email";

describe("formatEmailDate and renderLetterEmail", () => {
  it("formats ISO dates as day Month year", () => {
    expect(formatEmailDate("2026-12-27")).toBe("27 December 2026");
    expect(formatEmailDate("2027-02-05")).toBe("5 February 2027");
  });

  it("renders navy outline, ivory paper, gingham tape, avatar stamp, CTA button, and unsubscribe link", () => {
    const { html, text } = renderLetterEmail({
      subject: "Checking in",
      body: "Dear Alex,\n\nHope February is treating you well.\n\nWith love, Alex",
      sendDate: "2027-02-05",
      letterNumber: 2,
      totalLetters: 12,
      openUrl: "https://dearme.preethidurgaprasad.me/letter/letter-123",
      unsubscribeUrl:
        "https://dearme.preethidurgaprasad.me/unsubscribe?token=abc",
      siteUrl: "https://dearme.preethidurgaprasad.me",
      avatarFile: "img3.jpeg",
    });

    expect(html).toContain("#FFFAF0");
    expect(html).toContain("#23395D");
    expect(html).toContain(
      "https://dearme.preethidurgaprasad.me/stickers/gingham-tape.png"
    );
    expect(html).toContain(
      "https://dearme.preethidurgaprasad.me/avatars/img3.jpeg"
    );
    expect(html).toContain('alt="Pale blue gingham tape"');
    expect(html).toContain('alt="Your avatar stamp"');
    expect(html).toContain("5 February 2027");
    expect(html).toContain("Letter 2 of 12");
    expect(html).toContain(CREATOR_MAILTO);
    expect(html).toContain("Write to the creator");
    expect(html).toContain("Open in Dear 2027");
    expect(html).toContain(
      "https://dearme.preethidurgaprasad.me/letter/letter-123"
    );
    expect(html).toContain(
      "https://dearme.preethidurgaprasad.me/unsubscribe?token=abc"
    );

    expect(text).toContain("5 February 2027 | Letter 2 of 12");
    expect(text).toContain(
      "Open in Dear 2027: https://dearme.preethidurgaprasad.me/letter/letter-123"
    );
    expect(text).toContain(
      "Unsubscribe or delete your data: https://dearme.preethidurgaprasad.me/unsubscribe?token=abc"
    );
    expect(text).toContain(CREATOR_MAILTO);
  });

  it("adds a goodbye line from Pompom on the final scheduled letter", () => {
    const { html, text } = renderLetterEmail({
      subject: "Year end",
      body: "Dear Alex,\n\nWe made it!\n\nWith love, Alex",
      sendDate: "2027-12-27",
      letterNumber: 12,
      totalLetters: 12,
      openUrl: "https://dearme.preethidurgaprasad.me/letter/letter-12",
      unsubscribeUrl:
        "https://dearme.preethidurgaprasad.me/unsubscribe?token=abc",
      siteUrl: "https://dearme.preethidurgaprasad.me",
      avatarFile: "img1.jpeg",
    });

    expect(html).toContain("Letter 12 of 12");
    expect(html).toContain("Pompom loved carrying your words");
    expect(text).toContain("Pompom loved carrying your words");
  });

  it("renders welcome email with Pompom intro, preview letter, result button, and creator link", () => {
    const { html, text } = renderWelcomeEmail({
      name: "Karthik",
      note: "machan 2027 nalla irukanum da",
      previewSubject: "First check-in",
      previewBody: "Dei Karthik,\n\nNalla iru da.\n\nWith love, Karthik",
      previewSendDate: "2027-01-15",
      resultUrl: "https://dearme.preethidurgaprasad.me/write/result/writer-1",
      unsubscribeUrl:
        "https://dearme.preethidurgaprasad.me/unsubscribe?token=abc",
      siteUrl: "https://dearme.preethidurgaprasad.me",
      avatarFile: "img2.jpeg",
    });

    expect(html).toContain("Past you and future you just met");
    expect(html).toContain("Pompom");
    expect(html).toContain("First check-in");
    expect(html).toContain("Nalla iru da.");
    expect(html).toContain("Open your letters");
    expect(html).toContain(
      "https://dearme.preethidurgaprasad.me/write/result/writer-1"
    );
    expect(html).toContain(CREATOR_MAILTO);
    expect(text).toContain("Past you and future you just met");
    expect(text).toContain(
      "Open your letters: https://dearme.preethidurgaprasad.me/write/result/writer-1"
    );
  });
});
