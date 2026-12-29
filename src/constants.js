export const THEME_KEY = "wordvault.theme.v1";
export const ACCENT_KEY = "wordvault.accent.v1";
export const CATEGORIES = ["Work", "Daily", "Email", "Interview", "Grammar", "Other"];
export const STATUSES = ["New", "Learning", "Mastered"];
export const ACCENTS = [
  { value: "en-US", label: "US" },
  { value: "en-GB", label: "UK" }
];
export const LOGOS = {
  dark: "/kalemati-logo-dark.png?v=3",
  light: "/kalemati-logo-light.png?v=3"
};

// One practice session: enough to matter, short enough to finish on a commute.
export const SESSION_SIZE = 15;
export const MAX_NEW_PER_SESSION = 5;

// Stories need enough words to hang a scene on, but the last partial group
// should still be usable instead of sitting locked forever.
export const STORY_BATCH_SIZE = 10;
export const STORY_MIN_BATCH_SIZE = 4;

export const emptyForm = {
  english: "",
  arabic: "",
  meaning: "",
  example: "",
  usage: "",
  category: "Daily",
  status: "New"
};
