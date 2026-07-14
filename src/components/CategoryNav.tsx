import type { Category, LangMode } from '../types/menu';

interface CategoryNavProps {
  categories: Category[];
  activeCategory: string;
  onCategoryChange: (id: string) => void;
  langMode: LangMode;
}

export default function CategoryNav({
  categories,
  activeCategory,
  onCategoryChange,
  langMode,
}: CategoryNavProps) {
  return (
    <nav className="category-nav" id="category-nav">
      <button
        className={`cat-chip ${activeCategory === 'all' ? 'active' : ''}`}
        onClick={() => onCategoryChange('all')}
      >
        {langMode !== 'ar' && 'All'}
        {langMode === 'both' && ' / '}
        {langMode !== 'en' && 'الكل'}
      </button>
      {categories.filter(cat => cat.isActive).map(cat => (
        <button
          key={cat.id}
          className={`cat-chip ${activeCategory === cat.id ? 'active' : ''}`}
          onClick={() => onCategoryChange(cat.id)}
          id={`cat-${cat.id}`}
        >
          {langMode !== 'ar' && cat.english}
          {langMode === 'both' && ' / '}
          {langMode !== 'en' && (
            <span style={{ fontFamily: 'var(--font-ar)' }}>{cat.arabic}</span>
          )}
        </button>
      ))}
    </nav>
  );
}
