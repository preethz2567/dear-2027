import { describe, expect, it } from "vitest";
import { CREATOR_MAILTO } from "@/lib/constants";
import {
  formatEmailDate,
  renderLetterEmail,
  renderPompomOccasionEmail,
  renderWelcomeEmail,
} from "@/lib/email";
import { getOccasionForDate } from "@/lib/occasions";

describe("formatEmailDate and renderLetterEmail", () => {
  it("formats ISO dates as day Month year", () => {
    expect(formatEmailDate("2026-12-27")).toBe("27 December 2026");
    expect(formatEmailDate("2027-02-05")).toBe("5 February 2027");
  });

  it("renders navy outline, ivory paper, gingham tape, avatar stamp, CTA button, and unsubscribe link", () => {
    const { html, text } = renderLetterEmail({
      subject: "Checking in",
      body: "Dear Alex,\n\nHope February is treating you well.\n\nSecond paragraph hidden in email.\n\nWith love, Alex",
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
    expect(html).toContain("Open your letter");
    expect(html).toContain("Hope February is treating you well...");
    expect(html).not.toContain("Second paragraph hidden in email.");
    expect(html).toContain(
      "https://dearme.preethidurgaprasad.me/letter/letter-123"
    );
    expect(html).toContain(
      "https://dearme.preethidurgaprasad.me/unsubscribe?token=abc"
    );

    expect(text).toContain("5 February 2027 | Letter 2 of 12");
    expect(text).toContain(
      "Open your letter: https://dearme.preethidurgaprasad.me/letter/letter-123"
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
    expect(html).toContain("Open your letter");
    expect(html).toContain(
      "https://dearme.preethidurgaprasad.me/write/result/writer-1"
    );
    expect(html).toContain(CREATOR_MAILTO);
    expect(text).toContain("Past you and future you just met");
    expect(text).toContain(
      "Open your letter: https://dearme.preethidurgaprasad.me/write/result/writer-1"
    );
  });

  it("renders Pompom general occasion emails for New Year, Eid, Diwali, and Christmas 2027", () => {
    const newYear = getOccasionForDate("2027-01-01");
    const eidFitr = getOccasionForDate("2027-03-10");
    const eidAdha = getOccasionForDate("2027-05-17");
    const diwali = getOccasionForDate("2027-10-29");
    const christmas = getOccasionForDate("2027-12-25");
    expect(newYear?.key).toBe("new-year-2027");
    expect(eidFitr?.key).toBe("eid-al-fitr-2027");
    expect(eidAdha?.key).toBe("eid-al-adha-2027");
    expect(diwali?.key).toBe("diwali-2027");
    expect(christmas?.key).toBe("christmas-2027");
    expect(getOccasionForDate("2027-03-14")).toBeNull();

    const { html, text } = renderPompomOccasionEmail({
      name: "Preethi",
      occasion: newYear!,
      scheduleUrl: "https://dearme.preethidurgaprasad.me/write/result/writer-1",
      unsubscribeUrl: "https://dearme.preethidurgaprasad.me/unsubscribe?token=abc",
      siteUrl: "https://dearme.preethidurgaprasad.me",
      avatarFile: "img1.jpeg",
    });

    expect(html).toContain("Note from Pompom");
    expect(html).toContain("Happy New Year 2027!");
    expect(html).toContain("View your 2027 letters");
    expect(text).toContain("Happy New Year, Preethi!");
  });
});
