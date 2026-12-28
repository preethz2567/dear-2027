import { MASCOT_NAME } from "./constants";

export interface PompomOccasion {
  key: string;
  date: string;
  emailSubject: string;
  title: string;
  buildBody: (name: string) => string;
}

export const POMPOM_OCCASIONS: readonly PompomOccasion[] = [
  {
    key: "new-year-2027",
    date: "2027-01-01",
    emailSubject: `Happy New Year 2027 from ${MASCOT_NAME}!`,
    title: "Happy New Year 2027!",
    buildBody: (name) =>
      [
        `Happy New Year, ${name}!`,
        "",
        `It is ${MASCOT_NAME} dropping by on the very first morning of 2027. Wishing you a year filled with calm mornings, good health, and plenty of quiet peace.`,
        "",
        '"A new year does not ask you to rush. It only asks you to begin with kindness."',
        "",
        "Your personal letters are safely tucked in my satchel and will arrive right on schedule. Have a lovely start to 2027!",
        "",
        `With warm wishes,\n${MASCOT_NAME}`,
      ].join("\n"),
  },
  {
    key: "harvest-2027",
    date: "2027-01-14",
    emailSubject: `Warm wishes from ${MASCOT_NAME}`,
    title: "Wishing you warmth and abundance",
    buildBody: (name) =>
      [
        `Hey ${name},`,
        "",
        `${MASCOT_NAME} here with warm festive wishes for you and the people you care about. May today bring good food, easy laughter, and a restful pause.`,
        "",
        '"Gratitude turns an ordinary meal into a small celebration."',
        "",
        `Take it easy today,\n${MASCOT_NAME}`,
      ].join("\n"),
  },
  {
    key: "midyear-2027",
    date: "2027-07-01",
    emailSubject: `A mid-year hello from ${MASCOT_NAME}`,
    title: "Halfway through 2027",
    buildBody: (name) =>
      [
        `Hey ${name},`,
        "",
        `We are officially halfway through 2027! ${MASCOT_NAME} just wanted to check in with no pressure and no checklist, only a gentle wish for peace and steady days ahead.`,
        "",
        '"Rest is part of the road, never a detour from it."',
        "",
        `Cheering for you,\n${MASCOT_NAME}`,
      ].join("\n"),
  },
  {
    key: "diwali-2027",
    date: "2027-10-29",
    emailSubject: `Happy Diwali from ${MASCOT_NAME}!`,
    title: "Happy Diwali!",
    buildBody: (name) =>
      [
        `Happy Diwali, ${name}!`,
        "",
        `${MASCOT_NAME} is sending you warm wishes for a bright, peaceful, and joyful Diwali. May your home feel light, your food taste extra good, and your worries stay quiet tonight.`,
        "",
        '"Even the smallest lamp pushes back a whole room of dark."',
        "",
        `Warmest wishes,\n${MASCOT_NAME}`,
      ].join("\n"),
  },
  {
    key: "year-end-2027",
    date: "2027-12-25",
    emailSubject: `Warm holiday wishes from ${MASCOT_NAME}`,
    title: "Warm holiday wishes",
    buildBody: (name) =>
      [
        `Hey ${name},`,
        "",
        `Sending you warm, peaceful wishes as 2027 winds down. ${MASCOT_NAME} hopes today brings you quiet comfort, good company, and a breather you did not have to earn.`,
        "",
        '"Peace is often waiting right behind the things we decide to set down."',
        "",
        `With warmth,\n${MASCOT_NAME}`,
      ].join("\n"),
  },
];

export function getOccasionForDate(isoDate: string): PompomOccasion | null {
  return POMPOM_OCCASIONS.find((o) => o.date === isoDate) ?? null;
}
