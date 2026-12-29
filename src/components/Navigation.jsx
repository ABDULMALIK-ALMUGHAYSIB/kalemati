import { BookOpen, ClipboardList, Home, Library, Sunrise, Zap } from "lucide-react";

export function Navigation({ activePage, onNavigate }) {
  const items = [
    { id: "dashboard", label: "Home", icon: Home },
    { id: "daily", label: "Daily", icon: Sunrise },
    { id: "practice", label: "Practice", icon: Zap },
    { id: "list", label: "Words", icon: Library },
    { id: "review", label: "Stories", icon: BookOpen },
    { id: "lessons", label: "Lessons", icon: ClipboardList }
  ];

  return (
    <nav className="bottom-nav" aria-label="Main navigation">
      {items.map(({ id, label, icon: Icon }) => (
        <button
          key={id}
          type="button"
          className={activePage === id ? "active" : ""}
          onClick={() => onNavigate(id)}
        >
          <Icon size={19} />
          <span>{label}</span>
        </button>
      ))}
    </nav>
  );
}
