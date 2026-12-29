import { useMemo } from "react";
import { BookOpen, Flame, Plus, Zap } from "lucide-react";
import { StatCard } from "../components/StatCard";
import { todayKey } from "../utils/helpers";
import { isDue, hasBeenReviewed } from "../utils/srs";
import { SESSION_SIZE } from "../constants";

export function Dashboard({ entries, streak, reviewedToday, onNavigate }) {
  const stats = useMemo(() => {
    const today = todayKey();
    const due = entries.filter((entry) => isDue(entry));

    return {
      total: entries.length,
      newWords: entries.filter((entry) => !hasBeenReviewed(entry)).length,
      learning: entries.filter((entry) => entry.status === "Learning").length,
      mastered: entries.filter((entry) => entry.status === "Mastered").length,
      addedToday: entries.filter((entry) => todayKey(new Date(entry.dateAdded)) === today).length,
      due: due.length,
      sessionSize: Math.min(due.length, SESSION_SIZE)
    };
  }, [entries]);

  return (
    <section className="page-stack">
      <article className={`streak-panel${reviewedToday ? " active" : ""}`}>
        <div className="streak-flame">
          <Flame size={26} />
        </div>
        <div className="streak-copy">
          <strong>{streak} day{streak === 1 ? "" : "s"}</strong>
          <span>
            {reviewedToday
              ? "Practised today — streak is safe."
              : streak
              ? "Practise today to keep your streak."
              : "Practise today to start a streak."}
          </span>
        </div>
      </article>

      <button
        className="primary-button practice-cta"
        type="button"
        disabled={!stats.due}
        onClick={() => onNavigate("practice")}
      >
        <Zap size={20} />
        {stats.due ? `Practice ${stats.sessionSize} words` : "Nothing due today"}
      </button>

      {stats.due > stats.sessionSize ? (
        <p className="inline-note">{stats.due} words are due in total.</p>
      ) : null}

      <div className="stats-grid">
        <StatCard label="Total saved" value={stats.total} tone="ink" />
        <StatCard label="Not started" value={stats.newWords} tone="blue" />
        <StatCard label="Learning" value={stats.learning} tone="amber" />
        <StatCard label="Mastered" value={stats.mastered} tone="green" />
      </div>

      <article className="today-panel">
        <div>
          <span>Added today</span>
          <strong>{stats.addedToday}</strong>
        </div>
        <button className="home-add-button" type="button" onClick={() => onNavigate("add")}>
          <span className="home-add-icon">
            <Plus size={18} />
          </span>
          <span>Add word</span>
        </button>
      </article>

      <button className="secondary-button" type="button" onClick={() => onNavigate("review")}>
        <BookOpen size={20} />
        Stories
      </button>
    </section>
  );
}
