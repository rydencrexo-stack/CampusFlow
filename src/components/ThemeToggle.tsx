import { Moon, Sun } from "lucide-react";
import { useLocation } from "react-router-dom";
import { useTheme } from "../contexts/ThemeContext";

interface ThemeToggleProps {
  variant?: "sidebar" | "floating";
}

export default function ThemeToggle({
  variant = "sidebar",
}: ThemeToggleProps) {
  const { isDark, toggleTheme } = useTheme();
  const location = useLocation();

  // Floating toggle is only displayed on public pages.
  if (
    variant === "floating" &&
    (location.pathname.startsWith("/student") ||
      location.pathname.startsWith("/admin"))
  ) {
    return null;
  }

  const label = isDark ? "Switch to light mode" : "Switch to dark mode";
  const Icon = isDark ? Sun : Moon;

  if (variant === "floating") {
    return (
      <button
        type="button"
        onClick={toggleTheme}
        aria-label={label}
        title={label}
        className="fixed right-5 top-5 z-[100] flex h-11 items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-700 shadow-lg transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
      >
        <Icon size={17} />
        <span>{isDark ? "Light mode" : "Dark mode"}</span>
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={toggleTheme}
      aria-label={label}
      className="flex min-h-10 w-full items-center gap-3 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-[13px] font-medium text-slate-600 transition hover:bg-slate-100 hover:text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white"
    >
      <Icon size={17} />

      <span className="flex-1 text-left">
        {isDark ? "Light mode" : "Dark mode"}
      </span>

      <span className="text-[10px] text-slate-400">
        {isDark ? "ON" : "OFF"}
      </span>
    </button>
  );
}
