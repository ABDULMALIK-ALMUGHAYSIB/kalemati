// Loose English word matching, shared by the story highlighter and the quiz.
// The model (and real sentences) inflect words — "follow up" shows up as
// "followed up" — so comparisons are done on crude stems rather than exact text.

export function normalizeWord(value) {
  return String(value || "")
    .toLowerCase()
    .trim()
    .replace(/[^a-z' ]/g, "");
}

export function stemToken(token) {
  return token.replace(/(ing|ed|es|s)$/i, "");
}

function tokenize(value) {
  return normalizeWord(value).split(/\s+/).filter(Boolean).map(stemToken);
}

// Stemming is crude, so a prefix match covers forms it misses ("runn" from
// "running" vs "run", "tak" from "taking" vs "take"). It has to stay narrow:
// an unbounded prefix rule makes "a" match "and" and "up" match "update".
const MIN_PREFIX_MATCH = 3;
const MAX_PREFIX_GAP = 2;

function tokensMatch(token, targetToken) {
  if (token === targetToken) return true;

  const shorter = token.length < targetToken.length ? token : targetToken;
  const longer = token.length < targetToken.length ? targetToken : token;

  if (shorter.length < MIN_PREFIX_MATCH) return false;
  if (longer.length - shorter.length > MAX_PREFIX_GAP) return false;

  return longer.startsWith(shorter);
}

export function matchesTargetWord(text, target) {
  const textTokens = tokenize(text);
  const targetTokens = tokenize(target);

  if (!textTokens.length || textTokens.length !== targetTokens.length) return false;

  return textTokens.every((token, index) => tokensMatch(token, targetTokens[index]));
}

// True when a typed answer is close enough to the expected word.
export function answerMatches(answer, expected) {
  const typed = normalizeWord(answer);
  const target = normalizeWord(expected);

  if (!typed) return false;
  if (typed === target) return true;

  return matchesTargetWord(typed, target);
}

/**
 * Finds the slice of `sentence` that is an inflected form of `word`, so the
 * quiz can blank it out. Returns null when the sentence does not contain it.
 */
export function findWordSpan(sentence, word) {
  const text = String(sentence || "");
  const targetTokens = tokenize(word);
  if (!targetTokens.length || !text) return null;

  // Walk word-ish runs in the sentence and test each window of the right size.
  const runs = [...text.matchAll(/[A-Za-z']+/g)];
  if (runs.length < targetTokens.length) return null;

  for (let i = 0; i <= runs.length - targetTokens.length; i += 1) {
    const window = runs.slice(i, i + targetTokens.length);
    const phrase = text.slice(window[0].index, window[window.length - 1].index + window[window.length - 1][0].length);

    if (matchesTargetWord(phrase, word)) {
      return {
        start: window[0].index,
        end: window[window.length - 1].index + window[window.length - 1][0].length,
        text: phrase
      };
    }
  }

  return null;
}
