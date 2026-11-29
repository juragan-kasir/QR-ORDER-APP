import React from "react";
import { Sun, Moon } from "lucide-react";
import { useThemeStore } from "../store/useThemeStore";

const ThemeToggle: React.FC = () => {
  const { isDark, toggleTheme } = useThemeStore();

  return (
    <button
      onClick={toggleTheme}
      className="p-2 rounded-full hover:bg-muted transition-colors"
      aria-label="Toggle theme"
    >
      {isDark ? (
        <Sun size={20} className="text-yellow-400" />
      ) : (
        <Moon size={20} className="text-foreground/80" />
      )}
    </button>
  );
};

export default ThemeToggle;
