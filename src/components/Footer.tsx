import { SITE } from "../site";
import { tx } from "../lib/i18n";

export default function Footer() {
  return (
    <footer className="site-footer">
      <div className="wrap footer-inner mono">
        <span>© {new Date().getFullYear()} {SITE.name}</span>
        <span className="hide-sm">{tx("Scores are saved in your browser and nowhere else.", "Skorlar sadece senin tarayıcında saklanır, başka hiçbir yerde değil.")}</span>
        <button type="button" className="button button-ghost button-sm" onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}>
          {tx("Back to top", "Başa dön")} <span className="arrow up" aria-hidden>↑</span>
        </button>
      </div>
    </footer>
  );
}
