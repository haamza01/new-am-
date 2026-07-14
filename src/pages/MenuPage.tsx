import { useState, useEffect, useCallback, useRef } from 'react';
import { Link } from 'react-router-dom';
import type { MenuItem, LangMode, Category } from '../types/menu';
import Header from '../components/Header';
import SearchBar from '../components/SearchBar';
import CategoryNav from '../components/CategoryNav';
import FeaturedSection from '../components/FeaturedSection';
import ProductCard from '../components/ProductCard';
import ProductModal from '../components/ProductModal';
import { ChevronUp } from 'lucide-react';
import { AnimatePresence, motion } from 'framer-motion';

interface MenuPageProps {
  items: MenuItem[];
  categories: Category[];
}

export default function MenuPage({ items, categories }: MenuPageProps) {
  const [langMode, setLangMode] = useState<LangMode>('both');
  const [activeCategory, setActiveCategory] = useState('all');
  const [search, setSearch] = useState('');
  const [selectedItem, setSelectedItem] = useState<MenuItem | null>(null);
  const [isScrolled, setIsScrolled] = useState(false);
  const [showBackTop, setShowBackTop] = useState(false);
  const gridRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onScroll = () => {
      setIsScrolled(window.scrollY > 60);
      setShowBackTop(window.scrollY > 400);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    if (selectedItem) document.body.style.overflow = 'hidden';
    else document.body.style.overflow = '';
    return () => { document.body.style.overflow = ''; };
  }, [selectedItem]);

  const availableItems = items.filter(i => i.available);

  const filtered = useCallback(() => {
    let result = availableItems;
    // Filter out items that belong to inactive categories
    const activeCatIds = new Set(categories.filter(c => c.isActive).map(c => c.id));
    result = result.filter(i => activeCatIds.has(i.category));

    if (activeCategory !== 'all') {
      result = result.filter(i => i.category === activeCategory);
    }
    if (search.trim()) {
      const q = search.toLowerCase().trim();
      result = result.filter(i =>
        i.english.toLowerCase().includes(q) ||
        i.arabic.includes(q) ||
        i.description_en.toLowerCase().includes(q) ||
        (i.flavors && i.flavors.some(f => f.toLowerCase().includes(q)))
      );
    }
    return result;
  }, [availableItems, activeCategory, search, categories]);

  const featured = availableItems.filter(i => i.popular);

  const grouped = () => {
    const f = filtered();
    const activeCategories = categories.filter(c => c.isActive);
    if (activeCategory !== 'all') {
      const cat = activeCategories.find(c => c.id === activeCategory);
      return cat ? [{ category: cat, items: f }] : [];
    }
    const groups: { category: Category; items: MenuItem[] }[] = [];
    const sorted = [...activeCategories].sort((a, b) => a.order - b.order);
    sorted.forEach(cat => {
      const catItems = f.filter(i => i.category === cat.id).sort((a, b) => a.order - b.order);
      if (catItems.length > 0) groups.push({ category: cat, items: catItems });
    });
    return groups;
  };

  const handleCategoryChange = (id: string) => {
    setActiveCategory(id);
    if (gridRef.current) {
      const top = gridRef.current.offsetTop - 120;
      window.scrollTo({ top, behavior: 'smooth' });
    }
  };

  return (
    <div className="container">
      <Header langMode={langMode} setLangMode={setLangMode} isScrolled={isScrolled} />
      <SearchBar value={search} onChange={setSearch} langMode={langMode} />
      <CategoryNav
        categories={categories}
        activeCategory={activeCategory}
        onCategoryChange={handleCategoryChange}
        langMode={langMode}
      />

      {!search.trim() && activeCategory === 'all' && (
        <FeaturedSection items={featured} onItemClick={setSelectedItem} langMode={langMode} />
      )}

      <div ref={gridRef}>
        {grouped().length > 0 ? (
          grouped().map(g => (
            <section key={g.category.id} id={`section-${g.category.id}`} style={{ marginBottom: '24px' }}>
              <div className="section-heading">
                {langMode !== 'ar' && <span className="section-heading-en">{g.category.english}</span>}
                {langMode !== 'en' && <span className="section-heading-ar">{g.category.arabic}</span>}
              </div>
              <div className="product-grid">
                {g.items.map((item, idx) => (
                  <ProductCard
                    key={item.id}
                    item={item}
                    categoryImage={g.category.image}
                    onClick={() => setSelectedItem(item)}
                    langMode={langMode}
                    index={idx}
                  />
                ))}
              </div>
            </section>
          ))
        ) : (
          <div className="empty-state">
            <div className="empty-icon">☕</div>
            <div className="empty-text">No drinks found</div>
            <div className="empty-ar">لا توجد مشروبات</div>
          </div>
        )}
      </div>

      {/* Footer */}
      <footer className="menu-footer">
        <img src="/images/LOGO.png" alt="A M Gallery" className="footer-logo" />
        {langMode !== 'en' && <div className="footer-ar">شكراً لزيارتكم</div>}
        {langMode !== 'ar' && <div className="footer-en">Thank you for visiting</div>}
        <div className="footer-qr">QR Menu by A M Gallery</div>
        <div style={{ marginTop: '16px' }}>
          <Link
            to="/admin"
            className="admin-footer-link"
            style={{
              fontSize: '11px',
              color: 'rgba(255, 255, 255, 0.25)',
              textDecoration: 'none',
              letterSpacing: '0.05em',
              transition: 'color 0.2s ease',
            }}
            onMouseOver={e => e.currentTarget.style.color = 'rgba(255, 255, 255, 0.5)'}
            onMouseOut={e => e.currentTarget.style.color = 'rgba(255, 255, 255, 0.25)'}
          >
            {langMode === 'ar' ? 'دخول المسؤول' : langMode === 'en' ? 'Admin Access' : 'Admin Access / دخول المسؤول'}
          </Link>
        </div>
      </footer>

      {/* Back to top */}
      <AnimatePresence>
        {showBackTop && (
          <motion.button
            className="back-top-btn"
            onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
            initial={{ opacity: 0, scale: 0.8 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.8 }}
            transition={{ duration: 0.25 }}
            aria-label="Back to top"
          >
            <ChevronUp size={20} />
          </motion.button>
        )}
      </AnimatePresence>

      <ProductModal item={selectedItem} onClose={() => setSelectedItem(null)} langMode={langMode} />
    </div>
  );
}
