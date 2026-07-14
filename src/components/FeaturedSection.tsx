import type { MenuItem, LangMode } from '../types/menu';

interface FeaturedSectionProps {
  items: MenuItem[];
  onItemClick: (item: MenuItem) => void;
  langMode: LangMode;
}

export default function FeaturedSection({ items, onItemClick, langMode }: FeaturedSectionProps) {
  if (items.length === 0) return null;
  return (
    <section className="featured-wrap" id="featured">
      <div className="section-heading">
        {langMode !== 'ar' && <span className="section-heading-en">Best Sellers</span>}
        {langMode !== 'en' && <span className="section-heading-ar">الأكثر مبيعاً</span>}
      </div>
      <div className="featured-scroll">
        {items.map(item => (
          <div
            key={item.id}
            className="featured-card"
            onClick={() => onItemClick(item)}
            id={`featured-${item.id}`}
          >
            {item.image ? (
              <img src={item.image} alt={item.english} className="featured-card-img" loading="lazy" />
            ) : (
              <div className="featured-card-img" style={{
                background: 'linear-gradient(145deg, #2A2A2A, #1E1E1E)',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                fontSize: '36px',
              }}>
                ☕
              </div>
            )}
            <div className="featured-card-info">
              {langMode !== 'ar' && <div className="featured-card-en">{item.english}</div>}
              {langMode !== 'en' && <div className="featured-card-ar">{item.arabic}</div>}
              <div className="featured-card-price">
                {item.price} <span>QAR</span>
              </div>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
