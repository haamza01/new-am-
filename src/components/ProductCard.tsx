import { useState } from 'react';
import { motion } from 'framer-motion';
import type { MenuItem, LangMode } from '../types/menu';

interface ProductCardProps {
  item: MenuItem;
  categoryImage?: string;
  onClick: () => void;
  langMode: LangMode;
  index: number;
}

const placeholderClass: Record<string, string> = {
  'signature-coffee': 'placeholder-coffee',
  'cold-drinks': 'placeholder-cold',
  'tea': 'placeholder-tea',
  'matcha': 'placeholder-matcha',
  'mojito': 'placeholder-mojito',
  'espresso': 'placeholder-espresso',
};

const placeholderIcon: Record<string, string> = {
  'signature-coffee': '☕',
  'cold-drinks': '🧊',
  'tea': '🍵',
  'matcha': '🍃',
  'mojito': '🍹',
  'espresso': '☕',
};

export default function ProductCard({ item, categoryImage, onClick, langMode, index }: ProductCardProps) {
  const [loaded, setLoaded] = useState(false);
  const [imgError, setImgError] = useState(false);
  const hasImg = item.image && !imgError;

  return (
    <motion.article
      className="product-card"
      onClick={onClick}
      id={`product-${item.id}`}
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, ease: [0.2, 0, 0, 1], delay: index * 0.04 }}
    >
      <div className="card-img-wrap">
        {/* Badges */}
        <div className="card-badges">
          {item.popular && <span className="badge badge-popular">Popular</span>}
          {item.recommended && <span className="badge badge-pick">Pick</span>}
        </div>

        {/* Hot/Iced dots */}
        <div className="card-option-dots">
          {item.options.includes('Hot') && <span className="dot-hot" title="Hot" />}
          {item.options.includes('Iced') && <span className="dot-iced" title="Iced" />}
        </div>

        {hasImg ? (
          <>
            {!loaded && <div className="skeleton" style={{ position: 'absolute', inset: 0 }} />}
            <img
              src={item.image}
              alt={item.english}
              className="card-img"
              loading="lazy"
              onLoad={() => setLoaded(true)}
              onError={() => setImgError(true)}
              style={{ opacity: loaded ? 1 : 0 }}
            />
          </>
        ) : (
          <div className={`card-placeholder ${placeholderClass[item.category] || 'placeholder-coffee'}`}>
            {categoryImage && (categoryImage.startsWith('/') || categoryImage.startsWith('http')) ? (
              <img
                src={categoryImage}
                alt={item.english}
                style={{ width: '32px', height: '32px', objectFit: 'contain', opacity: 0.7 }}
              />
            ) : (
              <span>{categoryImage || placeholderIcon[item.category] || '☕'}</span>
            )}
          </div>
        )}
      </div>

      <div className="card-body">
        {langMode !== 'ar' && <div className="card-name-en">{item.english}</div>}
        {langMode !== 'en' && <div className="card-name-ar">{item.arabic}</div>}

        {langMode !== 'ar' && (
          <div className="card-desc">{item.description_en}</div>
        )}

        {item.flavors && item.flavors.length > 0 && (
          <div className="card-flavors">
            {item.flavors.map(f => (
              <span key={f} className="flavor-pill">{f}</span>
            ))}
          </div>
        )}

        <div className="card-price">
          {item.price} <span>QAR</span>
        </div>
      </div>
    </motion.article>
  );
}
