const DISTRESS_PATTERNS: RegExp[] = [
  // English
  /\bsuicid(e|al)\b/i,
  /\bkill\s+myself\b/i,
  /\bend\s+my\s+life\b/i,
  /\bwant\s+to\s+die\b/i,
  /\bdon'?t\s+want\s+to\s+live\b/i,
  /\bno\s+reason\s+to\s+live\b/i,
  /\bself[- ]?harm\b/i,
  /\bhurt\s+myself\b/i,
  /\bcut\s+myself\b/i,
  /\boverdose\b/i,
  /\bbetter\s+off\s+dead\b/i,
  /\bnot\s+worth\s+living\b/i,

  // Tanglish (Romanized Tamil)
  /\btharkolai\b/i,
  /\bsaaganum\b/i,
  /\bsaganum\b/i,
  /\bsaava\s+por(en|an)\b/i,
  /\buyir(a)?\s+vid(a|anum|uren)\b/i,
  /\bva?azha\s+pidik(k)?ala\b/i,
  /\bsuicide\s+pannik(k)?a\b/i,

  // Tamil script
  /தற்கொலை/,
  /சாக(ணும்|வேண்டும்)/,
  /உயிரை\s*விட/,
  /வாழ\s*(பிடிக்கல|விருப்பமில்லை)/,

  // Hinglish (Romanized Hindi)
  /\bkhudkushi\b/i,
  /\baatmahatya\b/i,
  /\bmarna\s+chaht(a|i)\b/i,
  /\bmar\s+ja+na\s+chaht(a|i)\b/i,
  /\bjeene\s+ka\s+mann?\s+nahi\b/i,
  /\bjeena\s+nahi\b/i,
  /\bkhud\s+ko\s+(nuksan|chot|khatam)\b/i,

  // Hindi (Devanagari script)
  /आत्महत्या/,
  /खुदकुशी/,
  /मरना\s*चाह(ता|ती)/,
  /मर\s*जाना\s*चाह(ता|ती)/,
  /जीने\s*का\s*मन\s*नहीं/,
  /खुद\s*को\s*(नुकसान|चोट|खत्म)/,
];

export function detectSeriousDistress(note: string): boolean {
  const normalized = note.trim();
  if (!normalized) return false;
  return DISTRESS_PATTERNS.some((pattern) => pattern.test(normalized));
}

export function buildSupportMessage(name: string): {
  subject: string;
  body: string;
} {
  return {
    subject: "A gentle check-in for you",
    body: [
      `Dear ${name},`,
      "",
      "When you wrote your note, things sounded really heavy. Instead of sending a usual letter, I wanted to pause and check in gently.",
      "",
      "You do not have to carry everything by yourself. If you are still going through a difficult time, please consider reaching out to someone you trust or talking with a trained supporter:",
      "",
      "- Tele-MANAS (India, 24x7, free and confidential): Call 14416",
      "- Find A Helpline (free, confidential support worldwide): https://findahelpline.com",
      "",
      "Take things one quiet step at a time.",
      "",
      "With care,",
      "Dear 2027",
    ].join("\n"),
  };
}
