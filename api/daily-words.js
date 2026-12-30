import OpenAI from "openai";
import { guard } from "./_auth.js";

const DAILY_COUNT = 3;
const WANTED_GENERAL = 2;
const WANTED_WORK = 1;
const categories = ["Work", "Daily", "Email", "Interview", "Grammar", "Other"];

export const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    words: {
      type: "array",
      items: {
        type: "object",
        additionalProperties: false,
        properties: {
          english: { type: "string" },
          arabic: { type: "string" },
          meaning: { type: "string" },
          example: { type: "string" },
          usage: { type: "string" },
          category: { type: "string", enum: categories },
          scope: { type: "string", enum: ["general", "work"] }
        },
        required: ["english", "arabic", "meaning", "example", "usage", "category", "scope"]
      }
    }
  },
  required: ["words"]
};

export const systemPrompt = `You pick English words and phrases for an Arabic-speaking learner to study today. He is a software engineer at Huawei in Saudi Arabia. He describes his own English as ordinary and says he is still learning.

Who he actually speaks English with
He is NOT in an American or British office. His colleagues are Saudi, Indian, Filipino, Egyptian, Chinese — mostly non-native speakers using English as the shared language. So the English worth teaching him is plain international English: words everyone understands, whatever their first language.

The single most important rule: PLAIN, NOT CLEVER
Pick ordinary words that get said everywhere. Reject anything figurative, idiomatic or native-speaker flavoured, however natural it sounds to an American ear.

- Reject idioms outright. No "play it by ear", "spill the beans", "out of the blue", "hit the ground running", "under the weather", "break the ice", "cut to the chase", "touch base", "circle back", "on the same page", "ramp up". A phrase whose meaning you cannot work out from its words is the wrong pick, because the colleague he is speaking to will not understand it either.
- Reject office slang and business buzzwords for the same reason.
- A good pick is transparent: he hears it once, the meaning is clear, and he can use it the same day.

What to favour
The richest source of plain-but-new vocabulary for him is ordinary multi-word English: common phrasal verbs and short everyday phrases whose meaning is clear once explained. Things in the shape of "look into", "point out", "end up", "run out of", "turn down", "fill in", "sort out", "in advance", "on purpose", "by mistake", "it depends", "I'd rather". These are said constantly by natives and non-natives alike, they are not figurative puzzles, and a learner at his stage usually knows only a handful of them. Single words are fine too when genuinely useful — but prefer the everyday one over the formal one.

Give SIX candidates, not three. The app shows him three — two general and one work — and discards any that turn out to overlap with vocabulary he already has. Six gives it room to do that, so make every one of the six a pick you would be glad for him to see.
- FOUR with scope "general": plain everyday English for ordinary situations — arranging to meet, explaining a problem, saying how he feels, describing something, shopping, travel, being polite, agreeing and disagreeing.
- TWO with scope "work": plain professional English for email, meetings, schedules and requests between colleagues. Avoid technical jargon he already reads in tickets, and avoid American office idioms.

Level
You will be shown a sample of the vocabulary he has already collected. Compare every candidate against it. If the candidate is as easy as, or easier than, the average word in that sample, it is too basic — pick something else. Aim just a little above the sample: close enough to use the same day, never rare or academic.

Too basic, never pick these or anything of the same difficulty: question, schedule, available, polite, answer, meeting, problem, important, help, start, finish, eat, big, happy, car, go, come, make sure, a lot of, talk about, think about.

The two tests every pick must pass: would a non-native colleague understand it immediately? And is there a real chance he does not already know it? If either answer is no, choose again.

Other rules:
- It must be real, natural English in that exact wording. Do not invent plausible-sounding combinations.
- Vary them. Not all from one topic, not all of the same grammatical shape.
- Never pick any word on the exclusion list, nor an obvious variation of one (if "follow up" is listed, do not pick "followed up" or "follow-up").

For each word provide:
- english: the word or phrase itself, lowercase unless it is normally capitalised.
- arabic: the translation, Arabic script only, in Modern Standard Arabic a Saudi reader finds natural. Translate the MEANING, not the words. No English, no transliteration, no parentheses.
- meaning: a simple English explanation that does NOT use the word itself or any form of it. Keep the explanation itself easy — explaining a plain word with harder words helps nobody.
- example: ONE natural sentence, 6-14 words, that CONTAINS the word. For the work pick, set it in an ordinary workplace situation: an email, a meeting, a deadline, a request to a colleague.
- usage: one short line on when to reach for it — the situation, not a restatement of the meaning.
- category: one of Work, Daily, Email, Interview, Grammar, Other.
- scope: "general" or "work", matching the split above.

Return JSON only.`;

// The model usually honours the two-general/one-work split but not always, so
// the result is checked rather than trusted.
export function hasWantedSplit(words) {
  if (words.length !== DAILY_COUNT) return false;
  const general = words.filter((word) => word.scope === "general").length;
  const work = words.filter((word) => word.scope === "work").length;
  return general === WANTED_GENERAL && work === WANTED_WORK;
}

function normalise(value) {
  return ` ${String(value).toLowerCase().replace(/[^a-z' ]/g, " ").replace(/\s+/g, " ").trim()} `;
}

/**
 * True when the learner effectively has this already — not just as the same
 * entry, but inside one. He had saved "I spilled the coffee by mistake", so
 * offering "by mistake" as a new word teaches him nothing. Exact matching
 * misses that; whole-phrase containment catches it.
 *
 * Only phrases worth comparing take part: a saved single word like "by" would
 * otherwise rule out every candidate containing it.
 */
export function coveredByKnown(candidate, knownPhrases) {
  const text = normalise(candidate);
  if (text.trim().length < 3) return false;

  return knownPhrases.some((known) => {
    const other = normalise(known);
    const words = other.trim().split(" ").length;
    if (words < 2 && other.trim().length < 5) return false;
    return text.includes(other) || other.includes(text);
  });
}

// Builds the final three from everything gathered, honouring the split when
// the pool allows it rather than returning whichever three arrived first.
export function selectWithSplit(pool) {
  const general = pool.filter((word) => word.scope === "general");
  const work = pool.filter((word) => word.scope === "work");

  if (general.length >= WANTED_GENERAL && work.length >= WANTED_WORK) {
    return [...general.slice(0, WANTED_GENERAL), ...work.slice(0, WANTED_WORK)];
  }

  return pool.slice(0, DAILY_COUNT);
}

function getOpenAIClient() {
  if (!process.env.OPENAI_API_KEY) {
    return null;
  }

  return new OpenAI({
    apiKey: process.env.OPENAI_API_KEY
  });
}

export default async function handler(req, res) {
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return res.status(405).json({ error: "Method not allowed." });
  }

  const user = await guard(req, res);
  if (!user) return undefined;

  const known = Array.isArray(req.body?.known)
    ? req.body.known
        .map((word) => (typeof word === "string" ? word.trim() : ""))
        .filter(Boolean)
    : [];

  // A slice of the learner's own vocabulary, used to calibrate difficulty.
  // Without it the model drifts toward safe beginner phrases.
  const sample = Array.isArray(req.body?.sample)
    ? req.body.sample
        .map((word) => (typeof word === "string" ? word.trim() : ""))
        .filter(Boolean)
        .slice(0, 40)
    : [];

  const openai = getOpenAIClient();
  if (!openai) {
    return res.status(500).json({
      error: "OPENAI_API_KEY is not configured on the server."
    });
  }

  async function pickWords() {
    const completion = await openai.chat.completions.create({
      // Not mini: choosing genuinely useful vocabulary at the right level, and
      // judging whether a phrase is idiomatic, is exactly where the smaller
      // model fell down. One call per set makes the cost difference trivial.
      model: "gpt-4o",
      // Higher than the single-word endpoint: the same prompt runs every time
      // a set is finished, so near-identical picks would get repetitive fast.
      temperature: 1,
      messages: [
        { role: "system", content: systemPrompt },
        {
          role: "user",
          content: [
            sample.length
              ? `His current level — a sample of vocabulary he has already collected:\n${sample.join(", ")}`
              : "He has no saved vocabulary yet; assume upper-intermediate.",
            known.length
              ? `Exclusion list — never pick any of these:\n${known.join(", ")}`
              : ""
          ]
            .filter(Boolean)
            .join("\n\n")
        }
      ],
      response_format: {
        type: "json_schema",
        json_schema: {
          name: "kalemati_daily_words",
          strict: true,
          schema: responseSchema
        }
      }
    });

    const generated = JSON.parse(completion.choices[0]?.message?.content || "{}");

    return (Array.isArray(generated.words) ? generated.words : [])
      .filter((word) => word?.english)
      .map((word) => ({
        english: word.english.trim(),
        arabic: word.arabic.trim(),
        meaning: word.meaning.trim(),
        example: word.example.trim(),
        usage: word.usage.trim(),
        category: categories.includes(word.category) ? word.category : "Other",
        scope: word.scope === "work" ? "work" : "general"
      }));
  }

  try {
    // The exclusion list is only advisory as far as the model is concerned — it
    // does re-suggest words that were explicitly ruled out. Filtering here is
    // what actually guarantees no repeats, and a second attempt tops the set
    // back up when filtering leaves it short or the scope split is wrong.
    const seen = new Set(known.map((word) => word.toLowerCase()));
    const pool = [];

    // Up to three attempts: filtering repeats can leave the pool short of
    // three, and the scope split sometimes needs another round of candidates
    // before two general and one work are available.
    for (let attempt = 0; attempt < 3; attempt += 1) {
      for (const word of await pickWords()) {
        const key = word.english.toLowerCase();
        if (seen.has(key)) continue;
        if (coveredByKnown(word.english, known)) continue;
        seen.add(key);
        pool.push(word);
      }

      if (hasWantedSplit(selectWithSplit(pool))) break;
    }

    const words = selectWithSplit(pool);

    if (!words.length) {
      return res.status(502).json({ error: "Could not pick today's words. Please try again." });
    }

    return res.status(200).json({ words });
  } catch (error) {
    console.error("Daily words generation failed:", error);
    const message =
      error?.code === "insufficient_quota" || error?.status === 429
        ? "OpenAI quota exceeded. Check your billing or try another API key."
        : "Could not pick today's words. Please try again.";

    return res.status(500).json({ error: message });
  }
}
