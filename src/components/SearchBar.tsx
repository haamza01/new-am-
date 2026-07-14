import { Search } from 'lucide-react';
import type { LangMode } from '../types/menu';

interface SearchBarProps {
  value: string;
  onChange: (v: string) => void;
  langMode: LangMode;
}

export default function SearchBar({ value, onChange, langMode }: SearchBarProps) {
  const placeholder =
    langMode === 'ar' ? 'ابحث عن مشروبك...' :
    langMode === 'en' ? 'Search drinks...' :
    'Search / ابحث...';

  return (
    <div className="search-wrap">
      <div className="search-box">
        <Search />
        <input
          id="search-input"
          type="text"
          className="search-input"
          placeholder={placeholder}
          value={value}
          onChange={e => onChange(e.target.value)}
          dir={langMode === 'ar' ? 'rtl' : 'ltr'}
          style={langMode === 'ar' ? {
            fontFamily: 'var(--font-ar)',
            paddingLeft: '14px',
            paddingRight: '40px',
            textAlign: 'right',
          } : undefined}
        />
      </div>
    </div>
  );
}
