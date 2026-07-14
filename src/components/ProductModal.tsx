import { motion, AnimatePresence } from 'framer-motion';
import { X } from 'lucide-react';
import type { MenuItem, LangMode } from '../types/menu';

interface ProductModalProps {
  item: MenuItem | null;
  onClose: () => void;
  langMode: LangMode;
}

const flavorAr: Record<string, string> = {
  'Classic': 'كلاسيك',
  'Vanilla': 'فانيلا',
  'Strawberry': 'فراولة',
  'Peach': 'خوخ',
  'Passion Fruit': 'باشن فروت',
};

const placeholderGrad: Record<string, string> = {
  'signature-coffee': 'linear-gradient(145deg, #E8DDD4, #D4C5B5)',
  'cold-drinks': 'linear-gradient(145deg, #D5E0E8, #BDD0DE)',
  'tea': 'linear-gradient(145deg, #E5DDD2, #D8CBBB)',
  'matcha': 'linear-gradient(145deg, #D5DFD0, #C0D1B8)',
  'mojito': 'linear-gradient(145deg, #D6E2D0, #C3D5B9)',
  'espresso': 'linear-gradient(145deg, #D7CCC8, #C4B5AE)',
};

const placeholderIcon: Record<string, string> = {
  'signature-coffee': '☕',
  'cold-drinks': '🧊',
  'tea': '🍵',
  'matcha': '🍃',
  'mojito': '🍹',
  'espresso': '☕',
};

export default function ProductModal({ item, onClose, langMode }: ProductModalProps) {
  return (
    <AnimatePresence>
      {item && (
        <motion.div
          className="modal-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.25 }}
          onClick={onClose}
          id="product-modal"
        >
          <motion.div
            className="modal-sheet"
            initial={{ y: '100%' }}
            animate={{ y: 0 }}
            exit={{ y: '100%' }}
            transition={{ duration: 0.4, ease: [0.32, 0.72, 0, 1] }}
            onClick={e => e.stopPropagation()}
          >
            <div className="modal-handle" />
            <button className="modal-close-btn" onClick={onClose} aria-label="Close">
              <X size={16} />
            </button>

            {/* Image */}
            <div className="modal-img-wrap">
              {item.image ? (
                <img src={item.image} alt={item.english} className="modal-img" />
              ) : (
                <div
                  className="modal-img"
                  style={{
                    background: placeholderGrad[item.category] || placeholderGrad['signature-coffee'],
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    fontSize: '64px',
                  }}
                >
                  {placeholderIcon[item.category] || '☕'}
                </div>
              )}
            </div>

            <div className="modal-body">
              {langMode !== 'ar' && <div className="modal-en">{item.english}</div>}
              {langMode !== 'en' && <div className="modal-ar">{item.arabic}</div>}

              <div className="modal-price">
                {item.price} <span>QAR</span>
              </div>

              {/* Options */}
              <div className="modal-options">
                {item.options.map(opt => (
                  <span key={opt} className={`modal-opt ${opt.toLowerCase()}`}>
                    {opt === 'Hot' ? '🔥 ' : '❄️ '}
                    {opt}
                    {langMode !== 'en' && (opt === 'Hot' ? ' / ساخن' : ' / مثلج')}
                  </span>
                ))}
              </div>

              {/* Flavors */}
              {item.flavors && item.flavors.length > 0 && (
                <div className="modal-flavors-section">
                  <div className="modal-flavors-label">
                    {langMode !== 'ar' ? 'Flavors' : ''}
                    {langMode === 'both' ? ' / ' : ''}
                    {langMode !== 'en' ? 'النكهات' : ''}
                  </div>
                  <div className="modal-flavor-pills">
                    {item.flavors.map(f => (
                      <span key={f} className="modal-flavor-pill">
                        {langMode !== 'ar' && f}
                        {langMode === 'both' && ' / '}
                        {langMode !== 'en' && (flavorAr[f] || f)}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {/* Description */}
              <div className="modal-desc-section">
                {langMode !== 'ar' && <p className="modal-desc-en">{item.description_en}</p>}
                {langMode !== 'en' && <p className="modal-desc-ar">{item.description_ar}</p>}
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
