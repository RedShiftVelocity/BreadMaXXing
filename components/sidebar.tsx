"use client";
import { Sun, Target, CheckSquare, Repeat, NotebookPen, Eye, Settings } from "lucide-react";
export const NAV = [
  { id: "today", label: "Today", Icon: Sun },
  { id: "goals", label: "Goals", Icon: Target },
  { id: "tasks", label: "Tasks", Icon: CheckSquare },
  { id: "habits", label: "Habits", Icon: Repeat },
  { id: "checkins", label: "Check-ins", Icon: NotebookPen },
  { id: "vision", label: "Vision", Icon: Eye },
  { id: "settings", label: "Settings", Icon: Settings },
] as const;
export type View = (typeof NAV)[number]["id"];
export function Sidebar({ active, onNavigate, dueCount = 0 }: {
  active: View; onNavigate?: (v: View) => void; dueCount?: number;
}) {
  return (
    <aside className="sidebar">
      <nav>
        {NAV.map(({ id, label, Icon }) => {
          const cls = `navitem ${active === id ? "active" : ""}`;
          const inner = (<>
            <Icon size={16} strokeWidth={2} /> {label}
            {id === "today" && dueCount > 0 && (
              <span className="ml-auto inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-neutral-900 px-1 text-[11px] font-semibold text-white">{dueCount}</span>
            )}
          </>);
          return onNavigate ? (
            <button key={id} className={cls} onClick={() => onNavigate(id)}>{inner}</button>
          ) : (
            <a key={id} href={`/#${id}`} className={cls} style={{ textDecoration: "none" }}>{inner}</a>
          );
        })}
      </nav>
      <div className="sidefoot">
        <p className="small" style={{ margin: 0 }}>admin@manishsinha.me</p>
        <p className="small" style={{ margin: 0 }}>Storage: Neon</p>
      </div>
    </aside>
  );
}
