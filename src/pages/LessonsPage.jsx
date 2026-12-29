import React, { useEffect, useMemo, useState } from "react";
import { Check } from "lucide-react";
import { lessons } from "../data/lessons";
import { fetchCompletedLessonIds, markLessonComplete, markLessonIncomplete } from "../lessonProgressRepository";

export function LessonsPage({ userId }) {
  const [selectedLessonId, setSelectedLessonId] = useState(null);
  const [completedIds, setCompletedIds] = useState(new Set());
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;

    fetchCompletedLessonIds()
      .then((ids) => {
        if (!cancelled) setCompletedIds(new Set(ids));
      })
      .catch((err) => {
        if (!cancelled) setError(err.message || "Could not load your lesson progress.");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, []);

  async function toggleComplete(lessonId) {
    const isComplete = completedIds.has(lessonId);
    const next = new Set(completedIds);

    try {
      if (isComplete) {
        next.delete(lessonId);
        setCompletedIds(next);
        await markLessonIncomplete(lessonId, userId);
      } else {
        next.add(lessonId);
        setCompletedIds(next);
        await markLessonComplete(lessonId, userId);
      }
    } catch (err) {
      setCompletedIds(completedIds);
      setError(err.message || "Could not update your lesson progress.");
    }
  }

  const selectedLesson = lessons.find((lesson) => lesson.id === selectedLessonId);

  if (selectedLesson) {
    return (
      <LessonDetails
        lesson={selectedLesson}
        completed={completedIds.has(selectedLesson.id)}
        onToggleComplete={() => toggleComplete(selectedLesson.id)}
        onBack={() => setSelectedLessonId(null)}
      />
    );
  }

  return (
    <section className="page-stack lessons-page">
      {error ? <p className="error-note" role="alert">{error}</p> : null}
      <div className="lesson-list">
        {lessons.map((lesson) => {
          const completed = completedIds.has(lesson.id);
          return (
            <button
              className={`lesson-card${completed ? " completed" : ""}`}
              key={lesson.id}
              type="button"
              disabled={loading}
              onClick={() => setSelectedLessonId(lesson.id)}
            >
              <div className="lesson-card-title-row">
                <span>{lesson.category}</span>
                {completed ? (
                  <span className="lesson-complete-badge">
                    <Check size={14} />
                    Done
                  </span>
                ) : null}
              </div>
              <h2>{lesson.title}</h2>
              <p>{lesson.description}</p>
              <div className="lesson-card-meta">
                <strong>{lesson.level}</strong>
                <strong>{lesson.duration}</strong>
                <strong>{lesson.sections.length} sections</strong>
              </div>
            </button>
          );
        })}
      </div>
    </section>
  );
}

function LessonDetails({ lesson, completed, onToggleComplete, onBack }) {
  const hasTips = lesson.tips?.length > 0;
  const hasCommonMistakes = lesson.commonMistakes?.length > 0;
  const hasSummary = lesson.summary?.length > 0;
  const hasGoldenRules = lesson.goldenRules?.length > 0;

  return (
    <section className="page-stack lessons-page">
      <button className="lesson-back-button" type="button" onClick={onBack}>
        Back to lessons
      </button>

      <article className="lesson-hero">
        <span>{lesson.category}</span>
        <h2>{lesson.title}</h2>
        <p>{lesson.description}</p>
        <div className="lesson-card-meta">
          <strong>{lesson.level}</strong>
          <strong>{lesson.duration}</strong>
          <strong>{lesson.sections.length} sections</strong>
        </div>
      </article>

      {hasTips ? (
        <article className="lesson-summary">
          <h3>Tips</h3>
          <div>
            {lesson.tips.map((tip) => (
              <p key={tip}>{tip}</p>
            ))}
          </div>
        </article>
      ) : null}

      <div className="lesson-section-list">
        {lesson.sections.map((section) => (
          <article className="lesson-section" key={section.title}>
            <h3>{section.title}</h3>
            <p>{section.body}</p>

            {section.examples?.length ? (
              <div className="lesson-examples">
                {section.examples.map((example) => (
                  <span key={example}>{example}</span>
                ))}
              </div>
            ) : null}

            {section.rule ? <p className="lesson-rule">{section.rule}</p> : null}

            {section.correct && section.wrong ? (
              <div className="lesson-pair">
                <p><strong>Correct</strong> {section.correct}</p>
                <p><strong>Wrong</strong> {section.wrong}</p>
              </div>
            ) : null}
          </article>
        ))}
      </div>

      {hasCommonMistakes ? (
        <article className="lesson-summary">
          <h3>Common Mistakes</h3>
          <div className="lesson-pair">
            {lesson.commonMistakes.map((mistake) => (
              <React.Fragment key={mistake.wrong}>
                <p><strong>Wrong</strong> {mistake.wrong}</p>
                <p><strong>Correct</strong> {mistake.correct}</p>
              </React.Fragment>
            ))}
          </div>
        </article>
      ) : null}

      {hasSummary ? (
        <article className="lesson-summary">
          <h3>Quick Summary</h3>
          <div>
            {lesson.summary.map(([question, answer]) => (
              <p key={question}>
                <span>{question}</span>
                <strong>{answer}</strong>
              </p>
            ))}
          </div>
        </article>
      ) : null}

      {hasGoldenRules ? (
        <article className="lesson-summary">
          <h3>Golden Rules</h3>
          <div className="lesson-pair">
            {lesson.goldenRules.map((rule) => (
              <React.Fragment key={rule.correct}>
                <p><strong>Correct</strong> {rule.correct}</p>
                <p><strong>Wrong</strong> {rule.wrong}</p>
              </React.Fragment>
            ))}
          </div>
        </article>
      ) : null}

      {completed ? (
        <p className="inline-note story-read-note">
          <Check size={16} />
          You've marked this lesson as done.
        </p>
      ) : null}
      <button
        type="button"
        className={completed ? "secondary-button" : "primary-button"}
        onClick={onToggleComplete}
      >
        <Check size={18} />
        {completed ? "Mark as not done" : "Mark as done"}
      </button>
    </section>
  );
}
