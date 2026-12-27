export const REACTION_OPTIONS = [
  { key: "loved_it", label: "Loved it" },
  { key: "made_me_smile", label: "Made me smile" },
  { key: "needed_this", label: "Needed this" },
  { key: "not_quite_me", label: "Not quite me" },
] as const;

export type LetterReaction = (typeof REACTION_OPTIONS)[number]["key"];

const VALID_REACTIONS = new Set<string>(REACTION_OPTIONS.map((r) => r.key));

export function isValidReaction(value: unknown): value is LetterReaction {
  return typeof value === "string" && VALID_REACTIONS.has(value);
}

export function parseReaction(value: unknown): LetterReaction | null {
  return isValidReaction(value) ? value : null;
}

export function getReactionLabel(reaction: LetterReaction): string {
  return (
    REACTION_OPTIONS.find((item) => item.key === reaction)?.label ?? reaction
  );
}
