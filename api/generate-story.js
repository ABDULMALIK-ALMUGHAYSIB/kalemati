import OpenAI from "openai";
import { guard } from "./_auth.js";

const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    story: { type: "string" },
    storyArabic: { type: "string" }
  },
  required: ["story", "storyArabic"]
};

const systemPrompt = `You are an English tutor helping an Arabic speaker remember vocabulary through storytelling.

You will receive a list of English words or phrases the learner is trying to remember. Write one short, coherent passage (6-10 sentences) in English that naturally uses every single word or phrase from the list at least once.

Setting:
- Default to the learner's workday as an engineer at Huawei (a tech company): one clear scene such as a standup meeting, a planning session, writing an email, a 1:1 with a manager, or finishing a task before a deadline.
- Only use a non-work everyday scene (home, family, errands, commute) if work genuinely does not fit most of the words.
- Commit to ONE single scene for the whole passage. Do not drift between settings — for example, do not start on a commute and then suddenly switch to answering work emails. Pick the one scene that lets every word be used naturally, then stay in it.

Natural usage (the most important rule):
- Every word must be used exactly the way a native speaker would actually say it in that scene — not just grammatically correct, but phrasing a real person would use.
- Some words come with the learner's own saved meaning, example sentence, or usage note. That is the exact sense they are trying to learn — use the word that way, not a different meaning of the same word. For example if "rush" is saved to mean "in a hurry," use it as being rushed/in a hurry, not as the noun "rush hour."
- If a word does not fit naturally in your chosen scene, pick a different scene rather than forcing an awkward sentence around it.
- Prefer short, direct sentences over compound sentences that cram multiple target words together unnaturally.

Rules:
- Wrap every target word or phrase in the story with double asterisks, e.g. **follow up**, exactly matching how it is used in the sentence (natural inflection is fine, e.g. **followed up**).
- Do not wrap any other word in double asterisks — only the exact words from the given list.
- Use every word from the list. Do not skip any. Before you answer, check the list once more and confirm each entry appears.
- Spread the target words out. Do not put more than two of them in the same sentence; a sentence stuffed with four target words teaches nothing.
- Keep grammar and vocabulary simple (intermediate English level). Every word that is NOT a target word should be one a beginner already knows, so the target words are the only new thing on the page.
- Give the passage a real ending — something resolves, is decided, or is sent. A list of events with no close is harder to remember.
- Then provide a natural Arabic translation of the same passage in storyArabic. Translate everything, including the target words themselves, into Arabic — storyArabic must be fully Arabic with no English words and no double asterisks left in it.
- Write the Arabic as a fluent translator would, matching sentence for sentence, not word for word. Use Modern Standard Arabic that a Saudi reader finds natural.
- Return JSON only.`;

function getOpenAIClient() {
  if (!process.env.OPENAI_API_KEY) {
    return null;
  }

  return new OpenAI({
    apiKey: process.env.OPENAI_API_KEY
  });
}

function buildWordList(words) {
  return words
    .map((word) => {
      const lines = [`- ${word.english}${word.arabic ? ` (${word.arabic})` : ""}`];
      if (word.meaning) lines.push(`  Saved meaning: ${word.meaning}`);
      if (word.example) lines.push(`  Saved example: ${word.example}`);
      if (word.usage) lines.push(`  Saved usage note: ${word.usage}`);
      return lines.join("\n");
    })
    .join("\n");
}

export default async function handler(req, res) {
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return res.status(405).json({ error: "Method not allowed." });
  }

  const user = await guard(req, res);
  if (!user) return undefined;

  const words = Array.isArray(req.body?.words) ? req.body.words : [];
  const cleanWords = words
    .map((word) => ({
      english: typeof word?.english === "string" ? word.english.trim() : "",
      arabic: typeof word?.arabic === "string" ? word.arabic.trim() : "",
      meaning: typeof word?.meaning === "string" ? word.meaning.trim() : "",
      example: typeof word?.example === "string" ? word.example.trim() : "",
      usage: typeof word?.usage === "string" ? word.usage.trim() : ""
    }))
    .filter((word) => word.english);

  if (!cleanWords.length) {
    return res.status(400).json({ error: "At least one word is required." });
  }

  const openai = getOpenAIClient();
  if (!openai) {
    return res.status(500).json({
      error: "OPENAI_API_KEY is not configured on Vercel."
    });
  }

  try {
    const completion = await openai.chat.completions.create({
      model: "gpt-4o-mini",
      temperature: 0.7,
      messages: [
        { role: "system", content: systemPrompt },
        { role: "user", content: `Words:\n${buildWordList(cleanWords)}` }
      ],
      response_format: {
        type: "json_schema",
        json_schema: {
          name: "kalemati_story_generation",
          strict: true,
          schema: responseSchema
        }
      }
    });

    const rawContent = completion.choices[0]?.message?.content;
    const generated = JSON.parse(rawContent || "{}");

    return res.status(200).json({
      story: generated.story || "",
      storyArabic: generated.storyArabic || ""
    });
  } catch (error) {
    console.error("Story generation failed:", error);
    const message =
      error?.code === "insufficient_quota" || error?.status === 429
        ? "OpenAI quota exceeded. Check your billing or try another API key."
        : "Story generation failed. Please try again.";

    return res.status(500).json({ error: message });
  }
}
