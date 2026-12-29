import { useEffect, useState } from "react";
import {
  Briefcase,
  Check,
  ChevronDown,
  ChevronUp,
  LoaderCircle,
  Plus,
  Sunrise
} from "lucide-react";
import { SpeakerButton } from "../components/SpeakerButton";
import { LoadingState } from "../components/LoadingState";
import { callApi } from "../api";
import { todayKey } from "../utils/helpers";
import { needsNewSet } from "../utils/dailySet";
import {
  fetchLatestDailySet,
  fetchSuggestedWords,
  markSetDone,
  saveDailyWords,
  updateDailyWords
} from "../dailyWordsRepository";

function DailyWordRow({ accent, word, onSave, savingKey, defaultExpanded }) {
  const [expanded, setExpanded] = useState(defaultExpanded);
  const isSaving = savingKey === word.english;
  const saved = Boolean(word.saved);

  return (
    <article className={`daily-word${saved ? " saved" : ""}`}>
      <button
        type="button"
        className="daily-word-head"
        onClick={() => setExpanded((value) => !value)}
        aria-expanded={expanded}
      >
        <span className="daily-word-main">
          <strong>{word.english}</strong>
          <span dir="rtl" lang="ar">{word.arabic}</span>
        </span>
        <span className="daily-word-tags">
          {saved ? <Check size={15} className="daily-saved-tick" /> : null}
          {word.scope === "work" ? (
            <span className="daily-chip work">
              <Briefcase size={12} />
              Work
            </span>
          ) : (
            <span className="daily-chip">General</span>
          )}
          {expanded ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
        </span>
      </button>

      {expanded ? (
        <div className="daily-word-body">
          <SpeakerButton text={word.english} accent={accent} />
          <p className="muted">{word.meaning}</p>
          <p className="example">"{word.example}"</p>
          <p className="daily-word-usage">{word.usage}</p>

          {saved ? (
            <p className="inline-note story-read-note">
              <Check size={15} />
              Saved to your words
            </p>
          ) : (
            <button
              className="secondary-button"
              type="button"
              disabled={isSaving}
              onClick={() => onSave(word)}
            >
              {isSaving ? <LoaderCircle className="spin" size={16} /> : <Plus size={16} />}
              {isSaving ? "Saving..." : "Add to my words"}
            </button>
          )}
        </div>
      ) : null}
    </article>
  );
}

export function DailyPage({ accent, entries, userId, onSaveWord }) {
  const [set, setSet] = useState(null);
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState("");
  const [savingKey, setSavingKey] = useState(null);
  const [finishing, setFinishing] = useState(false);

  useEffect(() => {
    if (!userId) return undefined;

    let cancelled = false;

    async function load() {
      setLoading(true);
      setError("");

      try {
        const latest = await fetchLatestDailySet();

        if (!needsNewSet(latest)) {
          if (!cancelled) setSet(latest);
          return;
        }

        if (!cancelled) setGenerating(true);

        const suggested = await fetchSuggestedWords().catch(() => []);
        const known = [...new Set([...entries.map((entry) => entry.english), ...suggested])];

        const data = await callApi("/api/daily-words", { known });
        const stored = await saveDailyWords({ userId, forDate: todayKey(), words: data.words });

        if (!cancelled) setSet(stored);
      } catch (err) {
        if (!cancelled) setError(err.message || "Could not load today's words.");
      } finally {
        if (!cancelled) {
          setGenerating(false);
          setLoading(false);
        }
      }
    }

    load();

    return () => {
      cancelled = true;
    };
    // entries only seeds the exclusion list when a set is generated; re-running
    // on every vocabulary change would regenerate needlessly.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [userId]);

  async function handleSave(word) {
    setSavingKey(word.english);
    setError("");

    try {
      await onSaveWord({
        english: word.english,
        arabic: word.arabic,
        meaning: word.meaning,
        example: word.example,
        usage: word.usage,
        category: word.category,
        status: "New"
      });

      const nextWords = set.words.map((item) =>
        item.english === word.english ? { ...item, saved: true } : item
      );
      setSet((current) => ({ ...current, words: nextWords }));
      await updateDailyWords(set.id, nextWords);
    } catch (err) {
      setError(err.message || "Could not save that word.");
    } finally {
      setSavingKey(null);
    }
  }

  async function handleDone() {
    setFinishing(true);
    setError("");

    try {
      const updated = await markSetDone(set.id);
      setSet(updated);
    } catch (err) {
      setError(err.message || "Could not mark these as done.");
    } finally {
      setFinishing(false);
    }
  }

  if (loading) {
    return <LoadingState text={generating ? "Picking your words..." : "Loading your words..."} />;
  }

  if (error && !set) {
    return (
      <section className="page-stack">
        <p className="error-note" role="alert">{error}</p>
      </section>
    );
  }

  if (!set?.words?.length) return null;

  const isDone = Boolean(set.completedOn);
  const savedCount = set.words.filter((word) => word.saved).length;

  return (
    <section className="page-stack">
      <article className={`daily-panel${isDone ? " done" : ""}`}>
        <header className="daily-panel-head">
          <Sunrise size={18} />
          <h2>{isDone ? "Done for today" : "Your words"}</h2>
          <small>
            {savedCount ? `${savedCount} of ${set.words.length} saved` : `${set.words.length} new`}
          </small>
        </header>

        {error ? <p className="error-note" role="alert">{error}</p> : null}

        <div className="daily-word-list">
          {set.words.map((word, index) => (
            <DailyWordRow
              key={word.english}
              accent={accent}
              word={word}
              savingKey={savingKey}
              defaultExpanded={index === 0 && !isDone}
              onSave={handleSave}
            />
          ))}
        </div>
      </article>

      {isDone ? (
        <p className="inline-note story-read-note">
          <Check size={16} />
          Finished. Three new words arrive tomorrow.
        </p>
      ) : (
        <button className="primary-button" type="button" disabled={finishing} onClick={handleDone}>
          {finishing ? <LoaderCircle className="spin" size={18} /> : <Check size={18} />}
          {finishing ? "Saving..." : "I've learned these"}
        </button>
      )}

      {!isDone ? (
        <p className="inline-note">
          These stay here until you finish them — nothing is lost if you skip a day.
        </p>
      ) : null}
    </section>
  );
}
