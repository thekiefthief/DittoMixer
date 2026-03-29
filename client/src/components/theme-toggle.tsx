import { Moon, Sun } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useTheme } from "@/components/theme-provider";

export function ThemeToggle() {
  const { theme, toggleTheme } = useTheme();

  return (
    <Button
      size="icon"
      variant="outline"
      onClick={toggleTheme}
      data-testid="button-theme-toggle"
      className="border-2"
    >
      {theme === "dark" ? <Sun className="w-4 h-4 retro-orange-accent" /> : <Moon className="w-4 h-4" />}
    </Button>
  );
}
