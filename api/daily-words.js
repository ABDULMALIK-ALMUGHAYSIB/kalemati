import OpenAI from "openai";
import { guard } from "./_auth.js";

const DAILY_COUNT = 3;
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

export const systemPrompt = `You pick three English words or phrases for an Arabic-speaking learner to study today. He is a software engineer at Huawei in Saudi Arabia, at an intermediate English level.

Pick exactly three:
- TWO with scope "general": everyday English a native speaker uses constantly — conversation, errands, feelings, describing things, social situations.
- ONE with scope "work": English used in a software or telecom workplace — standups, planning, email, code review, dealing with managers, deadlines, customers.

What makes a good pick:
- High value. Choose words he will genuinely hear or need this month, not rare or literary vocabulary. Prefer the common verb, phrasal verb or everyday phrase over an impressive-sounding single word.
- Teachable. A word with a clear, concrete use beats an abstract one.
- Not a beginner word. Skip words any beginner already knows (eat, big, happy, car). Aim just above his current level.
- Vary the three. Do not give three words from the same topic or three of the same part of speech.

You will be given a list of words the learner ALREADY has. Never pick any of those, nor an obvious variation of one (if he has "follow up", do not pick "followed up" or "follow-up"). Pick something genuinely new to him.

For each word provide:
- english: the word or phrase itself, lowercase unless it is normally capitalised.
- arabic: the translation, Arabic script only, Modern Standard Arabic a Saudi reader finds natural. No English, no transliteration, no parentheses.
- meaning: a simple English explanation that does NOT use the word itself or any form of it.
- example: ONE natural sentence, 6-14 words, that CONTAINS the word. For the work word, set it in a software or telecom workplace.
- usage: one short line on when to reach for it — the situation, not a restatement of the meaning.
- category: one of Work, Daily, Email, Interview, Grammar, Other.
- scope: "general" or "work", matching the split above.

Return JSON only.`;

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

  const openai = getOpenAIClient();
  if (!openai) {
    return res.status(500).json({
      error: "OPENAI_API_KEY is not configured on the server."
    });
  }

  try {
    const completion = await openai.chat.completions.create({
      model: "gpt-4o-mini",
      // Higher than the single-word endpoint: the same prompt runs every day,
      // so near-identical picks would get repetitive fast.
      temperature: 1,
      messages: [
        { role: "system", content: systemPrompt },
        {
          role: "user",
          content: known.length
            ? `Words he already has (never pick these):\n${known.join(", ")}`
            : "He has no saved words yet."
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
    const knownKeys = new Set(known.map((word) => word.toLowerCase()));

    const words = (Array.isArray(generated.words) ? generated.words : [])
      .filter((word) => word?.english && !knownKeys.has(word.english.trim().toLowerCase()))
      .slice(0, DAILY_COUNT)
      .map((word) => ({
        english: word.english.trim(),
        arabic: word.arabic.trim(),
        meaning: word.meaning.trim(),
        example: word.example.trim(),
        usage: word.usage.trim(),
        category: categories.includes(word.category) ? word.category : "Other",
        scope: word.scope === "work" ? "work" : "general"
      }));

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
