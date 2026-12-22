import type { Metadata } from "next";
import "./globals.css";
import { GeistSans } from "geist/font/sans";
export const metadata: Metadata = {
  title: "BreadMaXXing — Goal planner",
  description: "Goal planner: goals, metrics, subgoals, tasks, habits, check-ins.",
};
export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={GeistSans.className}>
      <body>
        <header className="topbar">
          <span className="logo">▲ BreadMaXXing</span>
          <span className="crumb">/</span>
          <span>Goal planner</span>
          <span className="spacer" />
          <a href="/docs">Docs</a>
          <span className="avatar" title="admin@manishsinha.me">M</span>
        </header>
        {children}
      </body>
    </html>
  );
}
