import { describe, expect, it } from "vitest";
import { getPompomReturnMessage } from "@/lib/pompom";

describe("getPompomReturnMessage", () => {
  it("formats singular and plural days until next scheduled letter", () => {
    expect(
      getPompomReturnMessage(["2026-12-27", "2027-01-01", "2027-02-01"], "2026-12-27")
    ).toBe("Pompom returns in 5 days");

    expect(getPompomReturnMessage(["2026-12-28"], "2026-12-27")).toBe(
      "Pompom returns in 1 day"
    );
  });

  it("handles today or all past letters", () => {
    expect(getPompomReturnMessage(["2026-12-27"], "2026-12-27")).toBe(
      "Pompom has a letter for you today!"
    );
    expect(getPompomReturnMessage(["2026-12-20"], "2026-12-27")).toBe(
      "Pompom finished delivering your 2027 letters!"
    );
  });
});
