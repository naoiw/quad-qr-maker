import type { ReactNode } from "react";

export default function SiteLayout({ current, children }: { current: "maker" | "education"; children: ReactNode }) {
  const base = import.meta.env.BASE_URL;
  const Brand = current === "maker" ? "h1" : "div";
  return (
    <div className="page">
      <header className="site-header">
        <Brand className="site-brand">
          <span className="brand-mark" aria-hidden="true">
            <svg viewBox="0 0 24 24" width="24" height="24" fill="none">
              <path d="M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z" stroke="currentColor" strokeWidth="2" />
              <path d="M6 6h1v1H6z M17 6h1v1h-1z M6 17h1v1H6z M17 17h1v1h-1z" fill="currentColor" />
            </svg>
          </span>QUAD QR MAKER
        </Brand>
        <nav className="site-nav" aria-label="ページ切り替え">
          <a href={base} aria-current={current === "maker" ? "page" : undefined}>Maker</a>
          <a href={base + "education/"} aria-current={current === "education" ? "page" : undefined}>Education</a>
        </nav>
      </header>
      {children}
      <footer className="site-footer"><span>QUAD QR MAKER</span><a href="https://github.com/naoiw/quad-qr-maker" target="_blank" rel="noopener noreferrer">GitHub ↗</a></footer>
    </div>
  );
}
