import type { Frequency } from "./validation";

const MS_PER_DAY = 24 * 60 * 60 * 1000;

function formatUtcDate(date: Date): string {
  return date.toISOString().slice(0, 10);
}

/**
 * Generates scheduled send dates (YYYY-MM-DD) through the end of 2027.
 * - "monthly": one date per month from the next month through Dec 2027.
 * - "random": 12 unique random dates between tomorrow and Dec 31, 2027, sorted chronologically.
 */
export function scheduleDatesThrough2027(
  frequency: Frequency,
  fromDate: Date = new Date()
): string[] {
  const endOf2027 = new Date(Date.UTC(2027, 11, 31));

  if (frequency === "monthly") {
    const dayOfMonth = Math.min(fromDate.getUTCDate(), 28);
    let year = fromDate.getUTCFullYear();
    let month = fromDate.getUTCMonth() + 1;

    if (month > 11) {
      year += 1;
      month = 0;
    }

    const dates: string[] = [];
    while (year < 2027 || (year === 2027 && month <= 11)) {
      dates.push(formatUtcDate(new Date(Date.UTC(year, month, dayOfMonth))));
      month += 1;
      if (month > 11) {
        year += 1;
        month = 0;
      }
    }

    if (dates.length === 0) {
      dates.push(formatUtcDate(endOf2027));
    }

    return dates;
  }

  const tomorrowMs = Date.UTC(
    fromDate.getUTCFullYear(),
    fromDate.getUTCMonth(),
    fromDate.getUTCDate() + 1
  );
  const startOf2027Ms = Date.UTC(2027, 0, 1);
  const startMs = Math.max(tomorrowMs, startOf2027Ms);
  const endMs = endOf2027.getTime();

  if (startMs >= endMs) {
    return [formatUtcDate(endOf2027)];
  }

  const totalDays = Math.floor((endMs - startMs) / MS_PER_DAY) + 1;
  const targetCount = Math.min(12, totalDays);
  const chosen = new Set<string>();

  while (chosen.size < targetCount) {
    const offsetDays = Math.floor(Math.random() * totalDays);
    const candidate = new Date(startMs + offsetDays * MS_PER_DAY);
    chosen.add(formatUtcDate(candidate));
  }

  return Array.from(chosen).sort();
}
