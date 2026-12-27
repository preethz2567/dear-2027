import { MASCOT_NAME } from "./constants";

const MS_PER_DAY = 24 * 60 * 60 * 1000;

export function getPompomReturnMessage(
  sendDates: string[],
  todayKolkata: string
): string {
  const futureDates = sendDates
    .filter((d) => d > todayKolkata)
    .sort((a, b) => a.localeCompare(b));

  if (futureDates.length === 0) {
    if (sendDates.some((d) => d === todayKolkata)) {
      return `${MASCOT_NAME} has a letter for you today!`;
    }
    return `${MASCOT_NAME} finished delivering your 2027 letters!`;
  }

  const nextDateMs = Date.parse(`${futureDates[0]}T00:00:00Z`);
  const todayMs = Date.parse(`${todayKolkata}T00:00:00Z`);
  if (Number.isNaN(nextDateMs) || Number.isNaN(todayMs)) {
    return `${MASCOT_NAME} will return soon!`;
  }

  const diffDays = Math.max(1, Math.round((nextDateMs - todayMs) / MS_PER_DAY));
  return `${MASCOT_NAME} returns in ${diffDays} ${diffDays === 1 ? "day" : "days"}`;
}
