import { useEffect, useMemo, useState } from "react";
import { AlertCircle, ArrowLeft, BookOpen, Check, Sparkles } from "lucide-react";
import { EmptyState } from "../components/EmptyState";
import { LoadingState } from "../components/LoadingState";
import { SpeakerButton } from "../components/SpeakerButton";
import { callApi } from "../api";
import { STORY_BATCH_SIZE, STORY_MIN_BATCH_SIZE } from "../constants";
import { batchKeyForWords, createStory, fetchStories, markStoryRead } from "../storyRepository";
import { fetchStruggleCounts } from "../reviewLogRepository";
import { matchesTargetWord } from "../utils/wordMatch";

const TROUBLE_STORY_SIZE = 8;

function sortByDateAddedAsc(entries) {
  return [...entries].sort((a, b) => new Date(a.dateAdded) - new Date(b.dateAdded));
}

/**
 * Groups saved words into story-sized sets. The final group is kept as long as
 * it has enough words to build a scene from — it used to be dropped entirely,
 * so the newest words could never appear in a story.
 */
function buildBatches(entries) {
  const ordered = sortByDateAddedAsc(entries);
  const batches = [];

  for (let i = 0; i < ordered.length; i += STORY_BATCH_SIZE) {
    const words = ordered.slice(i, i + STORY_BATCH_SIZE);
    if (words.length < STORY_MIN_BATCH_SIZE) break;

    batches.push({
      index: batches.length,
      from: i + 1,
      to: i + words.length,
      words,
      key: batchKeyForWords(words)
    });
  }

  return batches;
}

function StoryText({ story, words, accent }) {
  const [openIndex, setOpenIndex] = useState(null);
  const parts = useMemo(() => story.split(/\*\*(.+?)\*\*/g), [story]);

  return (
    <p className="story-text">
      {parts.map((part, index) => {
        // Only highlight words that are actually in the batch — the model
        // occasionally bolds extra words that were never in the target list.
        const matchedWord =
          index % 2 === 1 ? words.find((word) => matchesTargetWord(part, word.english)) : null;

        if (!matchedWord) {
          return <span key={index}>{part}</span>;
        }

        const isOpen = openIndex === index;
        return (
          <span key={index} className="story-highlight-wrap">
            <button
              type="button"
              className="story-highlight"
              onClick={() => setOpenIndex(isOpen ? null : index)}
            >
              {part}
            </button>
            {isOpen ? (
              <span className="story-highlight-card">
                <span dir="rtl" lang="ar">{matchedWord.arabic}</span>
                <SpeakerButton text={matchedWord.english} accent={accent} />
              </span>
            ) : null}
          </span>
        );
      })}
    </p>
  );
}

export function StoriesPage({ accent, entries, userId }) {
  const entryIdsKey = useMemo(() => entries.map((entry) => entry.id).sort().join("|"), [entries]);
  const batches = useMemo(
    () => buildBatches(entries),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [entryIdsKey]
  );
  const remainder = entries.length % STORY_BATCH_SIZE;
  const hasPendingRemainder = remainder > 0 && remainder < STORY_MIN_BATCH_SIZE;

  const [stories, setStories] = useState([]);
  const [storiesLoading, setStoriesLoading] = useState(true);
  const [storiesError, setStoriesError] = useState("");
  const [selectedStoryId, setSelectedStoryId] = useState(null);
  const [creatingKey, setCreatingKey] = useState(null);
  const [createError, setCreateError] = useState("");
  const [struggleCounts, setStruggleCounts] = useState(new Map());

  useEffect(() => {
    let cancelled = false;
    setStoriesLoading(true);

    Promise.all([fetchStories(), fetchStruggleCounts().catch(() => new Map())])
      .then(([data, counts]) => {
        if (cancelled) return;
        setStories(data);
        setStruggleCounts(counts);
      })
      .catch((error) => {
        if (!cancelled) setStoriesError(error.message || "Could not load your stories.");
      })
      .finally(() => {
        if (!cancelled) setStoriesLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, []);

  // Stories are matched on the words they contain, with the old positional
  // index kept as a fallback for rows saved before batch_key existed.
  const storyByKey = useMemo(() => {
    const map = new Map();
    for (const story of stories) {
      if (story.batchKey) map.set(story.batchKey, story);
    }
    return map;
  }, [stories]);

  const storyByIndex = useMemo(
    () => new Map(stories.filter((story) => story.batchIndex >= 0).map((story) => [story.batchIndex, story])),
    [stories]
  );

  const troubleStories = useMemo(
    () => stories.filter((story) => story.batchIndex < 0),
    [stories]
  );

  const troubleWords = useMemo(() => {
    if (!struggleCounts.size) return [];
    return entries
      .map((entry) => ({ entry, misses: struggleCounts.get(entry.id) || 0 }))
      .filter((item) => item.misses > 0)
      .sort((a, b) => b.misses - a.misses)
      .slice(0, TROUBLE_STORY_SIZE)
      .map((item) => item.entry);
  }, [entries, struggleCounts]);

  function findStory(batch) {
    return storyByKey.get(batch.key) || storyByIndex.get(batch.index) || null;
  }

  async function generate({ key, batchIndex, words }) {
    if (creatingKey !== null) return;
    setCreatingKey(key);
    setCreateError("");

    try {
      const data = await callApi("/api/generate-story", {
        words: words.map((entry) => ({
          english: entry.english,
          arabic: entry.arabic,
          meaning: entry.meaning,
          example: entry.example,
          usage: entry.usage
        }))
      });

      const saved = await createStory({
        userId,
        batchIndex,
        words: words.map((entry) => ({ id: entry.id, english: entry.english, arabic: entry.arabic })),
        story: data.story,
        storyArabic: data.storyArabic
      });

      setStories((current) => [...current, saved]);
      setSelectedStoryId(saved.id);
    } catch (error) {
      setCreateError(error.message || "Could not create the story.");
    } finally {
      setCreatingKey(null);
    }
  }

  async function handleMarkRead(story) {
    try {
      const updated = await markStoryRead(story.id);
      setStories((current) => current.map((item) => (item.id === updated.id ? updated : item)));
    } catch {
      // Not critical — the read flag is just a personal tracker.
    }
  }

  if (!entries.length) {
    return (
      <EmptyState
        icon={<BookOpen size={32} />}
        title="No stories yet"
        text="Save a few words first."
      />
    );
  }

  if (storiesLoading) {
    return <LoadingState text="Loading your stories..." />;
  }

  if (selectedStoryId) {
    const story = stories.find((item) => item.id === selectedStoryId);
    if (story) {
      return (
        <StoryDetail
          accent={accent}
          story={story}
          onMarkRead={() => handleMarkRead(story)}
          onBack={() => setSelectedStoryId(null)}
        />
      );
    }
  }

  const troubleKey = batchKeyForWords(troubleWords);
  const canBuildTroubleStory = troubleWords.length >= STORY_MIN_BATCH_SIZE;

  return (
    <section className="page-stack">
      {storiesError ? <p className="error-note" role="alert">{storiesError}</p> : null}
      {createError ? <p className="error-note" role="alert">{createError}</p> : null}

      {canBuildTroubleStory ? (
        <button
          type="button"
          className="story-batch-card trouble"
          disabled={creatingKey !== null}
          onClick={() =>
            generate({
              key: troubleKey,
              batchIndex: -(troubleStories.length + 1),
              words: troubleWords
            })
          }
        >
          <AlertCircle size={20} />
          <span>
            Story from your hardest words
            <small>
              {creatingKey === troubleKey
                ? "Creating story…"
                : `${troubleWords.length} words you keep missing in practice`}
            </small>
          </span>
        </button>
      ) : null}

      {troubleStories.length ? (
        <div className="story-batch-grid">
          {troubleStories.map((story, index) => (
            <button
              key={story.id}
              type="button"
              className={`story-batch-card${story.isRead ? " read" : ""}`}
              onClick={() => setSelectedStoryId(story.id)}
            >
              <AlertCircle size={20} />
              <span>
                Hardest words #{index + 1}
                <small>{story.isRead ? "Read" : "Ready to read"}</small>
              </span>
            </button>
          ))}
        </div>
      ) : null}

      <div className="story-batch-grid">
        {batches.map((batch) => {
          const story = findStory(batch);
          const isCreating = creatingKey === batch.key;

          return (
            <button
              key={batch.key}
              type="button"
              className={`story-batch-card${story?.isRead ? " read" : ""}`}
              disabled={creatingKey !== null}
              onClick={() =>
                story
                  ? setSelectedStoryId(story.id)
                  : generate({ key: batch.key, batchIndex: batch.index, words: batch.words })
              }
            >
              {story ? <BookOpen size={20} /> : <Sparkles size={20} />}
              <span>
                Words {batch.from}–{batch.to}
                <small>
                  {isCreating
                    ? "Creating story…"
                    : story
                    ? story.isRead
                      ? "Read"
                      : "Ready to read"
                    : `Tap to create a story${
                        batch.words.length < STORY_BATCH_SIZE ? ` (${batch.words.length} words)` : ""
                      }`}
                </small>
              </span>
            </button>
          );
        })}
      </div>

      {hasPendingRemainder ? (
        <p className="inline-note">
          {remainder} of {STORY_MIN_BATCH_SIZE} words saved toward your next story.
        </p>
      ) : null}
    </section>
  );
}

function StoryDetail({ accent, story, onMarkRead, onBack }) {
  const [showTranslation, setShowTranslation] = useState(false);
  const [showWordList, setShowWordList] = useState(false);

  const title =
    story.batchIndex < 0 ? "Your hardest words" : `Story ${story.batchIndex + 1}`;

  return (
    <section className="page-stack">
      <button type="button" className="story-back-button" onClick={onBack}>
        <ArrowLeft size={18} />
        Back to stories
      </button>

      <h2 className="story-batch-title">{title}</h2>

      <article className="story-card">
        <StoryText story={story.story} words={story.words} accent={accent} />
        <button
          type="button"
          className="secondary-button story-translate-button"
          onClick={() => setShowTranslation((value) => !value)}
        >
          {showTranslation ? "Hide translation" : "Translate story"}
        </button>
        {showTranslation ? (
          <p className="story-text story-text-arabic" dir="rtl" lang="ar">
            {story.storyArabic}
          </p>
        ) : null}
      </article>

      <button
        type="button"
        className="secondary-button story-translate-button"
        onClick={() => setShowWordList((value) => !value)}
      >
        {showWordList ? "Hide word list" : "Show word list"}
      </button>

      {showWordList ? (
        <div className="story-word-list">
          {story.words.map((word) => (
            <article key={word.id || word.english} className="story-word-row">
              <div className="center-title-row">
                <strong>{word.english}</strong>
                <SpeakerButton text={word.english} accent={accent} />
              </div>
              <p dir="rtl" lang="ar">{word.arabic}</p>
            </article>
          ))}
        </div>
      ) : null}

      {story.isRead ? (
        <p className="inline-note story-read-note">
          <Check size={16} />
          You've marked this story as read.
        </p>
      ) : (
        <button type="button" className="primary-button" onClick={onMarkRead}>
          <Check size={18} />
          Mark as read
        </button>
      )}
    </section>
  );
}
