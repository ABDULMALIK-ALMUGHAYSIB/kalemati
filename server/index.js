import "dotenv/config";
import express from "express";
import OpenAI from "openai";

const app = express();
const port = Number(process.env.PORT || 3001);
const categories = ["Work", "Daily", "Email", "Interview", "Grammar", "Other"];

app.use(express.json({ limit: "32kb" }));

const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    englishWordOrPhrase: { type: "string" },
    arabicTranslation: { type: "string" },
    simpleMeaning: { type: "string" },
    exampleSentence: { type: "string" },
    whenToUse: { type: "string" },
    category: { type: "string", enum: categories }
  },
  required: [
    "englishWordOrPhrase",
    "arabicTranslation",
    "simpleMeaning",
    "exampleSentence",
    "whenToUse",
    "category"
  ]
};

const literalSystemPrompt = `You are an English vocabulary assistant for an Arabic speaker building a personal vocabulary card.

The input is the exact word or phrase to translate literally to English (or keep as-is if already English) — even if it is a full question or sentence, translate it exactly. Do not shorten it, answer a different question, or replace it with something else.

Generate a vocabulary card with:
- English word or phrase (the literal translation)
- Arabic translation
- Simple English meaning
- Natural example sentence in English
- When to use it
- Suggested category from: Work, Daily, Email, Interview, Grammar, Other

Rules:
- Always fill arabicTranslation with Arabic text only.
- Keep the meaning simple and beginner-friendly.
- Make the example practical.
- If the input is about English rules, sentence structure, or grammar words, choose Grammar.
- If the word is useful for workplace or interviews, choose Work or Interview.
- Return JSON only.`;

const inferSystemPrompt = `You are an English vocabulary assistant for an Arabic speaker building a personal vocabulary card.

The input may be:
1. A direct word or phrase (English or Arabic) they want translated and explained.
2. A description or question (English or Arabic) asking what word or phrase fits a situation or feeling — for example "وش الكلمة اللي اقولها اذا انا احب واحد" or "what do you call someone who never gives up".

Decide which kind of input this is:
- If it's direct, use it as-is (translate Arabic to English first if needed).
- If it's a description or question, infer the single best English word or phrase that answers it, and treat that as the word.

Generate a vocabulary card with:
- English word or phrase
- Arabic translation
- Simple English meaning
- Natural example sentence in English
- When to use it
- Suggested category from: Work, Daily, Email, Interview, Grammar, Other

Rules:
- englishWordOrPhrase must be a short, natural English word or phrase — never a full sentence restating the user's question.
- Always fill arabicTranslation with Arabic text only.
- Keep the meaning simple and beginner-friendly.
- Make the example practical and, when the input was a description, reflect that situation naturally.
- If the input is about English rules, sentence structure, or grammar words, choose Grammar.
- If the word is useful for workplace or interviews, choose Work or Interview.
- Return JSON only.`;

function getOpenAIClient() {
  if (!process.env.OPENAI_API_KEY) {
    return null;
  }

  return new OpenAI({
    apiKey: process.env.OPENAI_API_KEY
  });
}

app.post("/api/generate-word", async (req, res) => {
  const word = typeof req.body?.word === "string" ? req.body.word.trim() : "";
  const inputLanguage = /[\u0600-\u06FF]/.test(word) ? "Arabic" : "English";
  const mode = req.body?.mode === "literal" ? "literal" : "infer";

  if (!word) {
    return res.status(400).json({ error: "Word is required." });
  }

  const openai = getOpenAIClient();
  if (!openai) {
    return res.status(500).json({
      error: "OPENAI_API_KEY is not configured on the backend."
    });
  }

  try {
    const completion = await openai.chat.completions.create({
      model: "gpt-4o-mini",
      temperature: 0.3,
      messages: [
        { role: "system", content: mode === "literal" ? literalSystemPrompt : inferSystemPrompt },
        {
          role: "user",
          content: `Input language: ${inputLanguage}\nInput word or phrase: ${word}`
        }
      ],
      response_format: {
        type: "json_schema",
        json_schema: {
          name: "word_vault_generation",
          strict: true,
          schema: responseSchema
        }
      }
    });

    const rawContent = completion.choices[0]?.message?.content;
    const generated = JSON.parse(rawContent || "{}");

    return res.json({
      englishWordOrPhrase: generated.englishWordOrPhrase,
      arabicTranslation: generated.arabicTranslation,
      simpleMeaning: generated.simpleMeaning,
      exampleSentence: generated.exampleSentence,
      whenToUse: generated.whenToUse,
      category: categories.includes(generated.category) ? generated.category : "Other"
    });
  } catch (error) {
    console.error("AI generation failed:", error);
    const message =
      error?.code === "insufficient_quota" || error?.status === 429
        ? "OpenAI quota exceeded. Check your billing or try another API key."
        : "AI generation failed. Please try again.";

    return res.status(500).json({
      error: message
    });
  }
});

const storyResponseSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    story: { type: "string" },
    storyArabic: { type: "string" }
  },
  required: ["story", "storyArabic"]
};

const storySystemPrompt = `You are an English tutor helping an Arabic speaker remember vocabulary through storytelling.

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
- Use every word from the list. Do not skip any.
- Keep grammar and vocabulary simple (intermediate English level).
- Then provide a natural Arabic translation of the same passage in storyArabic. Translate everything, including the target words themselves, into Arabic — storyArabic must be fully Arabic with no English words and no double asterisks left in it.
- Return JSON only.`;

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

app.post("/api/generate-story", async (req, res) => {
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
      error: "OPENAI_API_KEY is not configured on the backend."
    });
  }

  try {
    const completion = await openai.chat.completions.create({
      model: "gpt-4o-mini",
      temperature: 0.7,
      messages: [
        { role: "system", content: storySystemPrompt },
        { role: "user", content: `Words:\n${buildWordList(cleanWords)}` }
      ],
      response_format: {
        type: "json_schema",
        json_schema: {
          name: "word_vault_story_generation",
          strict: true,
          schema: storyResponseSchema
        }
      }
    });

    const rawContent = completion.choices[0]?.message?.content;
    const generated = JSON.parse(rawContent || "{}");

    return res.json({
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
});

app.listen(port, "127.0.0.1", () => {
  console.log(`WordVault API running at http://127.0.0.1:${port}`);
});
