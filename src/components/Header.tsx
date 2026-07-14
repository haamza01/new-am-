import type { LangMode } from '../types/menu';

interface HeaderProps {
  langMode: LangMode;
  setLangMode: (m: LangMode) => void;
  isScrolled: boolean;
}

export default function Header({ langMode, setLangMode, isScrolled }: HeaderProps) {
  return (
    <header className={`menu-header ${isScrolled ? 'scrolled' : ''}`} id="menu-header">
      <img
        src="/images/LOGO.png"
        alt="A M Gallery"
        className="menu-header-logo"
      />
      <div className="lang-toggle">
        <button
          className={`lang-btn ${langMode === 'both' ? 'active' : ''}`}
          onClick={() => setLangMode('both')}
        >
          Both
        </button>
        <button
          className={`lang-btn ${langMode === 'en' ? 'active' : ''}`}
          onClick={() => setLangMode('en')}
        >
          EN
        </button>
        <button
          className={`lang-btn ${langMode === 'ar' ? 'active' : ''}`}
          onClick={() => setLangMode('ar')}
          style={{ fontFamily: 'var(--font-ar)' }}
        >
          عربي
        </button>
      </div>
    </header>
  );
}
