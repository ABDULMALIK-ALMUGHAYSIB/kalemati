// Local dev backend.
//
// It mounts the same handlers Vercel runs in production instead of keeping a
// second copy of the prompts. The two used to drift apart whenever only one
// side was edited.

import "dotenv/config";
import express from "express";
import generateWord from "../api/generate-word.js";
import generateStory from "../api/generate-story.js";
import dailyWords from "../api/daily-words.js";

const app = express();
const port = Number(process.env.PORT || 3001);

app.use(express.json({ limit: "32kb" }));

function mount(path, handler) {
  app.all(path, (req, res) => {
    Promise.resolve(handler(req, res)).catch((error) => {
      console.error(`${path} failed:`, error);
      if (!res.headersSent) {
        res.status(500).json({ error: "Something went wrong. Please try again." });
      }
    });
  });
}

mount("/api/generate-word", generateWord);
mount("/api/generate-story", generateStory);
mount("/api/daily-words", dailyWords);

app.listen(port, "127.0.0.1", () => {
  console.log(`Kalemati API running at http://127.0.0.1:${port}`);
});
