import { setLang, useLang, type Lang } from "../lib/i18n";

const OPTIONS: { id: Lang; label: string; name: string }[] = [
  { id: "tr", label: "TR", name: "Türkçe" },
  { id: "en", label: "EN", name: "English" },
];

/** Türkçe / English. Turkish is the default. */
export default function LangToggle({ compact = false }: { compact?: boolean }) {
  const lang = useLang();
  return (
    <div className={`lang-toggle mono ${compact ? "is-compact" : ""}`} role="group" aria-label={lang === "en" ? "Language" : "Dil"}>
      {OPTIONS.map((o) => (
        <button
          key={o.id}
          type="button"
          lang={o.id}
          className={lang === o.id ? "is-on" : ""}
          aria-pressed={lang === o.id}
          title={o.name}
          onClick={() => setLang(o.id)}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}
