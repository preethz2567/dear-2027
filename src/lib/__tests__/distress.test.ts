import { describe, expect, it } from "vitest";
import { buildSupportMessage, detectSeriousDistress } from "@/lib/distress";

describe("detectSeriousDistress", () => {
  it("flags serious distress across English, Tanglish, Tamil, Hinglish, and Hindi", () => {
    expect(detectSeriousDistress("Sometimes I want to die.")).toBe(true);
    expect(detectSeriousDistress("romba kashtama irukku, saaganum pola irukku")).toBe(true);
    expect(detectSeriousDistress("எனக்கு வாழ பிடிக்கல, சாகணும்")).toBe(true);
    expect(detectSeriousDistress("yaar ab jeene ka mann nahi hai, marna chahta hoon")).toBe(true);
    expect(detectSeriousDistress("मुझे जीने का मन नहीं है, मरना चाहता हूं")).toBe(true);
  });

  it("does not flag ordinary reflection notes in any language", () => {
    expect(
      detectSeriousDistress("Work was stressful this year, hope 2027 is calmer!")
    ).toBe(false);
    expect(
      detectSeriousDistress("machan indha varsham romba busy-a pochu, next year chill pannanum")
    ).toBe(false);
    expect(
      detectSeriousDistress("yaar kaam bahut tha par 2027 mein thoda break lena hai")
    ).toBe(false);
  });
});

describe("buildSupportMessage", () => {
  it("includes Tele-MANAS 14416 and findahelpline.com without 988 or 741741", () => {
    const msg = buildSupportMessage("Alex");
    expect(msg.body).toContain("Dear Alex,");
    expect(msg.body).toContain("14416");
    expect(msg.body).toContain("Tele-MANAS");
    expect(msg.body).toContain("https://findahelpline.com");
    expect(msg.body).not.toContain("988");
    expect(msg.body).not.toContain("741741");
  });
});
