import { describe, expect, it } from "vitest";
import { scheduleDatesThrough2027 } from "@/lib/schedule";

describe("scheduleDatesThrough2027", () => {
  it("schedules 12 monthly dates in 2027 when starting in Dec 2026", () => {
    const dates = scheduleDatesThrough2027(
      "monthly",
      new Date("2026-12-25T10:00:00.000Z")
    );
    expect(dates).toHaveLength(12);
    expect(dates[0]).toBe("2027-01-25");
    expect(dates[11]).toBe("2027-12-25");
    for (const date of dates) {
      expect(date).toMatch(/^2027-\d{2}-\d{2}$/);
    }
  });

  it("clamps monthly day to 28 for short months", () => {
    const dates = scheduleDatesThrough2027(
      "monthly",
      new Date("2027-01-31T00:00:00.000Z")
    );
    expect(dates[0]).toBe("2027-02-28");
    expect(dates).toHaveLength(11);
  });

  it("schedules 12 unique sorted random dates starting no earlier than 2027-01-01", () => {
    const dates = scheduleDatesThrough2027(
      "random",
      new Date("2026-12-25T10:00:00.000Z")
    );
    expect(dates).toHaveLength(12);
    expect(new Set(dates).size).toBe(12);

    const sorted = [...dates].sort();
    expect(dates).toEqual(sorted);

    for (const date of dates) {
      expect(date >= "2027-01-01").toBe(true);
      expect(date <= "2027-12-31").toBe(true);
    }
  });
});
