import { ACCENTS, ACCENT_KEY, THEME_KEY } from "../constants";

// Local calendar day, not UTC. toISOString() would roll the day over at 03:00
// local time in Riyadh and mis-count anything added late at night.
export function todayKey(date = new Date()) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function daysBetweenKeys(laterKey, earlierKey) {
  const later = new Date(`${laterKey}T00:00:00`);
  const earlier = new Date(`${earlierKey}T00:00:00`);
  return Math.round((later - earlier) / (24 * 60 * 60 * 1000));
}

export function formatDate(value) {
  if (!value) return "";
  return new Intl.DateTimeFormat("en", {
    month: "short",
    day: "numeric",
    year: "numeric"
  }).format(new Date(value));
}

export function loadTheme() {
  try {
    return localStorage.getItem(THEME_KEY) || "light";
  } catch {
    return "light";
  }
}

export function saveTheme(theme) {
  localStorage.setItem(THEME_KEY, theme);
}

export function loadAccent() {
  try {
    const storedAccent = localStorage.getItem(ACCENT_KEY);
    return ACCENTS.some((accent) => accent.value === storedAccent) ? storedAccent : "en-US";
  } catch {
    return "en-US";
  }
}

export function saveAccent(accent) {
  localStorage.setItem(ACCENT_KEY, accent);
}

export function containsArabic(value) {
  return /[؀-ۿ]/.test(value);
}

// Fisher-Yates. A `sort(() => Math.random() - 0.5)` comparator is not a fair
// shuffle and visibly favours the original order, which matters when the
// result is a set of quiz answers.
export function shuffle(items) {
  const result = [...items];
  for (let i = result.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

export function pageTitle(page) {
  return {
    dashboard: "Dashboard",
    daily: "Today's Words",
    add: "Add Word",
    list: "Vocabulary",
    practice: "Practice",
    review: "Stories",
    lessons: "Lessons"
  }[page];
}
