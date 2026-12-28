import { Moon, Sun } from "lucide-react";
import { useTheme } from "../context/ThemeContext";

export default function ThemeToggle({ className = "" }) {
  const { isDark, toggleTheme } = useTheme();

  return (
    <button
      type="button"
      onClick={toggleTheme}
      title={isDark ? "Switch to Cream Light Mode" : "Switch to Forest Dark Mode"}
      aria-label={isDark ? "Switch to Cream Light Mode" : "Switch to Forest Dark Mode"}
      className={`group relative inline-flex h-9 w-16 items-center rounded-full border p-1 transition-all duration-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-forest focus-visible:ring-offset-2 ${
        isDark
          ? "border-sage/35 bg-deep/90 shadow-inner"
          : "border-forest/20 bg-warm/90 shadow-sm"
      } ${className}`}
    >
      <span
        className={`flex h-7 w-7 items-center justify-center rounded-full transition-all duration-300 ${
          isDark
            ? "translate-x-7 bg-lime text-deep shadow-sm"
            : "translate-x-0 bg-forest text-cream shadow-sm"
        }`}
      >
        {isDark ? <Moon className="h-3.5 w-3.5" /> : <Sun className="h-3.5 w-3.5" />}
      </span>
    </button>
  );
}
