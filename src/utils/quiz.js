// Builds review questions from the words already saved — no AI call needed.

import { shuffle } from "./helpers";
import { findWordSpan } from "./wordMatch";

export const QUESTION_TYPES = {
  AR_TO_EN: "ar-to-en",
  EN_TO_AR: "en-to-ar",
  CLOZE: "cloze",
  LISTEN: "listen",
  RECALL: "recall"
};

const CHOICE_COUNT = 4;

function pickDistractors(entry, pool, field) {
  const own = String(entry[field] || "").trim().toLowerCase();

  const candidates = pool.filter((other) => {
    if (other.id === entry.id) return false;
    const value = String(other[field] || "").trim();
    return value && value.toLowerCase() !== own;
  });

  // Same-category words make the choice meaningfully harder than random ones.
  const sameCategory = candidates.filter((other) => other.category === entry.category);
  const ordered = [...shuffle(sameCategory), ...shuffle(candidates.filter((other) => other.category !== entry.category))];

  const seen = new Set();
  const distractors = [];

  for (const candidate of ordered) {
    const value = String(candidate[field]).trim();
    const key = value.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    distractors.push(value);
    if (distractors.length === CHOICE_COUNT - 1) break;
  }

  return distractors;
}

function buildChoiceQuestion(entry, pool, type) {
  const field = type === QUESTION_TYPES.AR_TO_EN ? "english" : "arabic";
  const distractors = pickDistractors(entry, pool, field);

  if (distractors.length < CHOICE_COUNT - 1) return null;

  const answer = String(entry[field]).trim();

  return {
    type,
    entry,
    answer,
    choices: shuffle([answer, ...distractors])
  };
}

function buildClozeQuestion(entry) {
  const span = findWordSpan(entry.example, entry.english);
  if (!span) return null;

  return {
    type: QUESTION_TYPES.CLOZE,
    entry,
    answer: span.text,
    before: entry.example.slice(0, span.start),
    after: entry.example.slice(span.end)
  };
}

function buildListenQuestion(entry) {
  return {
    type: QUESTION_TYPES.LISTEN,
    entry,
    answer: entry.english
  };
}

function buildRecallQuestion(entry) {
  return {
    type: QUESTION_TYPES.RECALL,
    entry,
    answer: entry.english
  };
}

/**
 * Picks a question format for a word. Early levels lean on recognition
 * (multiple choice, listening); higher levels demand production (typing the
 * word, filling a gap) because recognition stops proving anything.
 */
export function buildQuestion(entry, pool, { seed = Math.random() } = {}) {
  const level = entry.reviewLevel ?? 0;

  const preferred =
    level >= 3
      ? [QUESTION_TYPES.CLOZE, QUESTION_TYPES.LISTEN, QUESTION_TYPES.AR_TO_EN, QUESTION_TYPES.EN_TO_AR]
      : level >= 1
      ? [QUESTION_TYPES.AR_TO_EN, QUESTION_TYPES.CLOZE, QUESTION_TYPES.EN_TO_AR, QUESTION_TYPES.LISTEN]
      : [QUESTION_TYPES.AR_TO_EN, QUESTION_TYPES.EN_TO_AR, QUESTION_TYPES.LISTEN];

  // Rotate the preference order per card so a session is not all one format.
  const offset = Math.floor(seed * preferred.length);
  const order = [...preferred.slice(offset), ...preferred.slice(0, offset)];

  for (const type of order) {
    const question =
      type === QUESTION_TYPES.CLOZE
        ? buildClozeQuestion(entry)
        : type === QUESTION_TYPES.LISTEN
        ? buildListenQuestion(entry)
        : buildChoiceQuestion(entry, pool, type);

    if (question) return question;
  }

  return buildRecallQuestion(entry);
}

export function isTypedQuestion(question) {
  return question.type === QUESTION_TYPES.CLOZE || question.type === QUESTION_TYPES.LISTEN;
}

export const QUESTION_PROMPTS = {
  [QUESTION_TYPES.AR_TO_EN]: "Which English word means this?",
  [QUESTION_TYPES.EN_TO_AR]: "What does this word mean?",
  [QUESTION_TYPES.CLOZE]: "Fill in the missing word",
  [QUESTION_TYPES.LISTEN]: "Listen, then type the word",
  [QUESTION_TYPES.RECALL]: "Do you remember this word?"
};
