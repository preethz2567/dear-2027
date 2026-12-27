import { describe, expect, it } from "vitest";
import { formatEmailDate, renderLetterEmail } from "@/lib/email";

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
    expect(html).toContain("Open in Dear 2027");
    expect(html).toContain(
      "https://dearme.preethidurgaprasad.me/letter/letter-123"
    );
    expect(html).toContain(
      "https://dearme.preethidurgaprasad.me/unsubscribe?token=abc"
    );

    expect(text).toContain("5 February 2027");
    expect(text).toContain(
      "Open in Dear 2027: https://dearme.preethidurgaprasad.me/letter/letter-123"
    );
    expect(text).toContain(
      "Unsubscribe or delete your data: https://dearme.preethidurgaprasad.me/unsubscribe?token=abc"
    );
  });
});
