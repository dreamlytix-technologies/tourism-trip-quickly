"use client";
import { useSyncExternalStore } from "react";
import { Moon, Sun } from "./icons";

type Theme = "light" | "dark";
const root = () => document.documentElement;
const saved = () => { try { return localStorage.getItem("theme"); } catch { return null; } };
const watch = (changed: () => void) => {
  const seen = new MutationObserver(changed), device = matchMedia("(prefers-color-scheme: light)");
  seen.observe(root(), { attributeFilter: ["data-theme"] });
  // Until someone chooses, keep following the device.
  const follow = () => { if (!saved()) root().dataset.theme = device.matches ? "light" : "dark"; };
  device.addEventListener("change", follow);
  return () => { seen.disconnect(); device.removeEventListener("change", follow); };
};

export function ThemeToggle() {
  const theme = useSyncExternalStore<Theme>(watch, () => (root().dataset.theme === "light" ? "light" : "dark"), () => "light");
  const next = theme === "light" ? "dark" : "light";
  const change = () => { root().dataset.theme = next; try { localStorage.setItem("theme", next); } catch { /* Private browsing: the choice lasts for this page. */ } };
  return (
    <button type="button" onClick={change} aria-label={`Switch to ${next} mode`}
      className="grid size-10 shrink-0 place-items-center rounded-full border border-line bg-abyss/60 backdrop-blur-md transition-all hover:border-edge hover:bg-frost/8 hover:text-ion">
      {theme === "light" ? <Moon /> : <Sun />}
    </button>
  );
}
