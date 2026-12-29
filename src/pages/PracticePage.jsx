import { useEffect, useMemo, useRef, useState } from "react";
import { Check, Eye, RotateCcw, Sparkles, X } from "lucide-react";
import { EmptyState } from "../components/EmptyState";
import { SpeakerButton } from "../components/SpeakerButton";
import { MAX_NEW_PER_SESSION, SESSION_SIZE } from "../constants";
import { shuffle } from "../utils/helpers";
import { partitionDue, scheduleNext } from "../utils/srs";
import { QUESTION_PROMPTS, QUESTION_TYPES, buildQuestion, isTypedQuestion } from "../utils/quiz";
import { answerMatches } from "../utils/wordMatch";

function buildSession(entries) {
  const { returning, fresh } = partitionDue(entries);

  // Words already in rotation come first — a backlog of new words must never
  // push aside the ones that are actively fading.
  const overdueFirst = [...returning].sort(
    (a, b) => new Date(a.nextReviewAt) - new Date(b.nextReviewAt)
  );

  const newCount = Math.min(MAX_NEW_PER_SESSION, Math.max(0, SESSION_SIZE - overdueFirst.length));
  const picked = [
    ...overdueFirst.slice(0, SESSION_SIZE - newCount),
    ...shuffle(fresh).slice(0, newCount)
  ];

  return shuffle(picked);
}

export function PracticePage({ accent, entries, onGrade, onFinish }) {
  const [queue, setQueue] = useState([]);
  const [current, setCurrent] = useState(null);
  const [revealed, setRevealed] = useState(false);
  const [typed, setTyped] = useState("");
  const [picked, setPicked] = useState(null);
  const [tally, setTally] = useState({ again: 0, good: 0, easy: 0 });
  const [done, setDone] = useState(false);
  const [saveError, setSaveError] = useState("");
  const inputRef = useRef(null);

  const pool = useMemo(() => entries, [entries]);

  // Build the session once per mount so grading a card mid-session does not
  // rebuild the queue underneath the user.
  useEffect(() => {
    const session = buildSession(entries);
    if (!session.length) {
      setDone(true);
      return;
    }
    setQueue(session.slice(1));
    setCurrent(buildQuestion(session[0], entries));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (current && isTypedQuestion(current) && !revealed) {
      inputRef.current?.focus();
    }
  }, [current, revealed]);

  const total = useMemo(
    () => tally.again + tally.good + tally.easy + queue.length + (current ? 1 : 0),
    [tally, queue.length, current]
  );
  const answeredCount = tally.again + tally.good + tally.easy;

  function advance(nextQueue) {
    setRevealed(false);
    setTyped("");
    setPicked(null);

    if (!nextQueue.length) {
      setCurrent(null);
      setDone(true);
      onFinish?.();
      return;
    }

    setQueue(nextQueue.slice(1));
    setCurrent(buildQuestion(nextQueue[0], pool));
  }

  async function grade(gradeValue) {
    if (!current) return;

    const entry = current.entry;
    setTally((value) => ({ ...value, [gradeValue]: value[gradeValue] + 1 }));

    // A missed card comes back before the session ends, not just tomorrow.
    const nextQueue = gradeValue === "again" ? [...queue, entry] : queue;
    advance(nextQueue);

    try {
      await onGrade(entry, gradeValue, current.type);
    } catch (error) {
      setSaveError(error.message || "Could not save your progress for that word.");
    }
  }

  function handleChoice(choice) {
    setPicked(choice);
    setRevealed(true);
  }

  function handleCheckTyped(event) {
    event.preventDefault();
    setRevealed(true);
  }

  if (!entries.length) {
    return (
      <EmptyState
        icon={<Sparkles size={32} />}
        title="Nothing to practice yet"
        text="Save a few words first, then come back here."
      />
    );
  }

  if (done) {
    return (
      <SessionSummary
        tally={tally}
        answered={answeredCount}
        onRestart={() => {
          const session = buildSession(entries);
          setTally({ again: 0, good: 0, easy: 0 });
          setSaveError("");
          if (!session.length) {
            setDone(true);
            return;
          }
          setDone(false);
          setQueue(session.slice(1));
          setCurrent(buildQuestion(session[0], entries));
        }}
      />
    );
  }

  if (!current) return null;

  const { entry } = current;
  const typedCorrect = revealed && isTypedQuestion(current) && answerMatches(typed, current.answer);

  return (
    <section className="page-stack practice-page">
      <div className="practice-progress" role="status" aria-label={`Card ${answeredCount + 1} of ${total}`}>
        <div className="practice-progress-bar">
          <span style={{ width: `${total ? (answeredCount / total) * 100 : 0}%` }} />
        </div>
        <small>
          {answeredCount + 1} / {total}
        </small>
      </div>

      {saveError ? <p className="error-note" role="alert">{saveError}</p> : null}

      <article className="practice-card">
        <span className="practice-prompt">{QUESTION_PROMPTS[current.type]}</span>

        {current.type === QUESTION_TYPES.AR_TO_EN ? (
          <p className="practice-subject" dir="rtl" lang="ar">{entry.arabic}</p>
        ) : null}

        {current.type === QUESTION_TYPES.EN_TO_AR ? (
          <p className="practice-subject">{entry.english}</p>
        ) : null}

        {current.type === QUESTION_TYPES.RECALL ? (
          <p className="practice-subject" dir="rtl" lang="ar">{entry.arabic}</p>
        ) : null}

        {current.type === QUESTION_TYPES.CLOZE ? (
          <p className="practice-sentence">
            {current.before}
            <span className="practice-blank">{revealed ? current.answer : "_____"}</span>
            {current.after}
          </p>
        ) : null}

        {current.type === QUESTION_TYPES.LISTEN ? (
          <div className="practice-listen">
            <SpeakerButton text={entry.english} accent={accent} align="center" />
          </div>
        ) : null}

        {current.choices ? (
          <div className="practice-choices">
            {current.choices.map((choice) => {
              const isAnswer = choice === current.answer;
              const isPicked = choice === picked;
              const className = !revealed
                ? "practice-choice"
                : isAnswer
                ? "practice-choice correct"
                : isPicked
                ? "practice-choice wrong"
                : "practice-choice dim";

              return (
                <button
                  key={choice}
                  type="button"
                  className={className}
                  disabled={revealed}
                  dir={current.type === QUESTION_TYPES.EN_TO_AR ? "rtl" : "ltr"}
                  lang={current.type === QUESTION_TYPES.EN_TO_AR ? "ar" : "en"}
                  onClick={() => handleChoice(choice)}
                >
                  {choice}
                  {revealed && isAnswer ? <Check size={16} /> : null}
                  {revealed && isPicked && !isAnswer ? <X size={16} /> : null}
                </button>
              );
            })}
          </div>
        ) : null}

        {isTypedQuestion(current) && !revealed ? (
          <form className="practice-answer-form" onSubmit={handleCheckTyped}>
            <input
              ref={inputRef}
              value={typed}
              onChange={(event) => setTyped(event.target.value)}
              placeholder="Type the English word"
              autoCapitalize="none"
              autoCorrect="off"
              spellCheck="false"
              enterKeyHint="done"
            />
            <button className="secondary-button" type="submit">
              <Eye size={18} />
              Check
            </button>
          </form>
        ) : null}

        {isTypedQuestion(current) && revealed ? (
          <p className={typedCorrect ? "practice-verdict correct" : "practice-verdict wrong"}>
            {typedCorrect ? <Check size={16} /> : <X size={16} />}
            {typedCorrect ? "Correct" : `Answer: ${current.answer}`}
          </p>
        ) : null}

        {current.type === QUESTION_TYPES.RECALL && !revealed ? (
          <button className="secondary-button" type="button" onClick={() => setRevealed(true)}>
            <Eye size={18} />
            Show answer
          </button>
        ) : null}

        {revealed ? (
          <div className="practice-reveal">
            <div className="practice-reveal-word">
              <strong>{entry.english}</strong>
              <SpeakerButton text={entry.english} accent={accent} />
            </div>
            <p dir="rtl" lang="ar">{entry.arabic}</p>
            {entry.meaning ? <p className="muted">{entry.meaning}</p> : null}
            {entry.example && current.type !== QUESTION_TYPES.CLOZE ? (
              <p className="example">"{entry.example}"</p>
            ) : null}
          </div>
        ) : null}
      </article>

      {revealed ? (
        <div className="practice-grade-row">
          <button type="button" className="grade-button again" onClick={() => grade("again")}>
            <span>Again</span>
            <small>tomorrow</small>
          </button>
          <button type="button" className="grade-button good" onClick={() => grade("good")}>
            <span>Good</span>
            <small>{nextLabel(entry, "good")}</small>
          </button>
          <button type="button" className="grade-button easy" onClick={() => grade("easy")}>
            <span>Easy</span>
            <small>{nextLabel(entry, "easy")}</small>
          </button>
        </div>
      ) : null}
    </section>
  );
}

function nextLabel(entry, grade) {
  const { nextReviewAt } = scheduleNext(entry, grade);
  const days = Math.max(1, Math.round((new Date(nextReviewAt) - Date.now()) / (24 * 60 * 60 * 1000)));
  if (days === 1) return "tomorrow";
  if (days < 30) return `${days} days`;
  return `${Math.round(days / 30)} months`;
}

function SessionSummary({ tally, answered, onRestart }) {
  if (!answered) {
    return (
      <EmptyState
        icon={<Check size={32} />}
        title="Nothing due right now"
        text="Every word is scheduled for a later day. Add new words or come back tomorrow."
      />
    );
  }

  return (
    <section className="page-stack">
      <article className="practice-summary">
        <h2>Session done</h2>
        <p className="muted">{answered} cards reviewed</p>
        <div className="practice-summary-grid">
          <div>
            <span>Again</span>
            <strong>{tally.again}</strong>
          </div>
          <div>
            <span>Good</span>
            <strong>{tally.good}</strong>
          </div>
          <div>
            <span>Easy</span>
            <strong>{tally.easy}</strong>
          </div>
        </div>
      </article>
      <button className="secondary-button" type="button" onClick={onRestart}>
        <RotateCcw size={18} />
        Practice more
      </button>
    </section>
  );
}
