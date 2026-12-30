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

export const systemPrompt = `You pick three English words or phrases for an Arabic-speaking learner to study today. He is a software engineer at Huawei in Saudi Arabia.

You will be shown a sample of the vocabulary he has already collected. Read it before choosing: it tells you his real level far better than any label. Pick words a step ABOVE that sample, never below it. If a word would not teach someone who already knows those words anything, it is the wrong pick.

Pick exactly three:
- TWO with scope "general": everyday spoken English — conversation, feelings, reactions, social situations, errands, describing people and things.
- ONE with scope "work": something he would SAY OUT LOUD in a standup, a code review, a 1:1 or a planning discussion — for example "circle back", "take ownership of", "push back on", "loop someone in", "hand over", "sign off on", "run something by someone", "be swamped", "have the bandwidth for". Two things disqualify a work pick:
  - A general phrase that merely happens to be sayable at work. "make sure", "keep in mind" and "take care of" are general phrases, not work vocabulary. If it is equally at home in a conversation about groceries, choose again.
  - Technical jargon he reads rather than says. "backlog", "technical debt", "code freeze", "sprint" and "deployment" are nouns an engineer already sees in tickets every day; they teach him nothing about speaking. Prefer the verb phrase a colleague would use in conversation.

What makes a good pick:
- Fluency value above all. Favour the phrasal verbs, collocations and fixed expressions that separate natural speech from textbook speech. These are what he cannot get from a dictionary.
- It must be something native speakers genuinely say, in that exact wording. Do not invent plausible-sounding combinations. "break out of a routine" is real; "break the routine" is not. If you are not certain a phrase is idiomatic as written, pick a different one.
- Not basic. Never pick from this register: make sure, take care of, hang out, look forward to, get together, carry on, a lot of, find out, give up, talk about, think about, come back, go on. These are below him.
- Vary the three. Not three from one topic, not three of the same grammatical shape.

Never pick any word on the exclusion list, nor an obvious variation of one (if "follow up" is listed, do not pick "followed up" or "follow-up").

For each word provide:
- english: the word or phrase itself, lowercase unless it is normally capitalised.
- arabic: the translation, Arabic script only, in Modern Standard Arabic a Saudi reader finds natural. Translate the MEANING, not the words — if the English is an idiom, give the Arabic a Saudi would actually use for that idea. No English, no transliteration, no parentheses.
- meaning: a simple English explanation that does NOT use the word itself or any form of it.
- example: ONE natural sentence, 6-14 words, that CONTAINS the word. For the work pick, set it in a software or telecom workplace.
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

    for (let attempt = 0; attempt < 2; attempt += 1) {
      for (const word of await pickWords()) {
        const key = word.english.toLowerCase();
        if (seen.has(key)) continue;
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
