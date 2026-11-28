import { useEffect, useRef, useState } from "react";
import { play } from "../lib/sound";
import { tx } from "../lib/i18n";

/** Copies a short plain-text result to the clipboard. */
export default function ShareButton({ text }: { text: string }) {
  const [state, setState] = useState<"idle" | "copied" | "failed">("idle");
  const t = useRef(0);
  useEffect(() => () => window.clearTimeout(t.current), []);

  const copy = async () => {
    const full = `${text}\n${window.location.href}`;
    try {
      await navigator.clipboard.writeText(full);
      setState("copied");
      play("blip");
    } catch {
      setState("failed");
    }
    window.clearTimeout(t.current);
    t.current = window.setTimeout(() => setState("idle"), 2200);
  };

  return (
    <button type="button" className="button button-ghost" onClick={copy}>
      <span aria-live="polite">{state === "copied" ? tx("Copied to clipboard", "Panoya kopyalandı") : state === "failed" ? tx("Couldn't copy", "Kopyalanamadı") : tx("Copy result", "Sonucu kopyala")}</span>
    </button>
  );
}
