import { useState, useRef } from 'react';
import { Plus, Edit2, Trash2, Eye, EyeOff, Download, Upload, RotateCcw, LogOut } from 'lucide-react';
import type { MenuItem, Category } from '../types/menu';
import AdminProductForm from './AdminProductForm';
import AdminCategoryForm from './AdminCategoryForm';
import { AnimatePresence, motion } from 'framer-motion';

interface AdminDashboardProps {
  items: MenuItem[];
  categories: Category[];
  addItem: (item: MenuItem) => Promise<void>;
  updateItem: (id: string, updates: Partial<MenuItem>) => Promise<void>;
  deleteItem: (id: string) => Promise<void>;
  reorderItems: (items: MenuItem[]) => Promise<void>;
  addCategory: (cat: Category) => Promise<void>;
  updateCategory: (id: string, updates: Partial<Category>) => Promise<void>;
  deleteCategory: (id: string, moveToCategoryId?: string) => Promise<void>;
  reorderCategories: (categories: Category[]) => Promise<void>;
  exportData: () => string;
  importData: (json: string) => Promise<boolean>;
  resetToDefaults: () => Promise<void>;
  onLogout: () => void;
}

export default function AdminDashboard({
  items,
  categories,
  addItem,
  updateItem,
  deleteItem,
  reorderItems,
  addCategory,
  updateCategory,
  deleteCategory,
  reorderCategories,
  exportData,
  importData,
  resetToDefaults,
  onLogout,
}: AdminDashboardProps) {
  const [activeTab, setActiveTab] = useState<'products' | 'categories'>('products');
  const [editingItem, setEditingItem] = useState<MenuItem | null>(null);
  const [isAdding, setIsAdding] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  // Category states
  const [editingCategory, setEditingCategory] = useState<Category | null>(null);
  const [isAddingCategory, setIsAddingCategory] = useState(false);
  const [deletingCategoryId, setDeletingCategoryId] = useState<string | null>(null);
  const [categoryDeleteWarning, setCategoryDeleteWarning] = useState<string | null>(null); // contains category ID
  const [moveToCategoryId, setMoveToCategoryId] = useState<string>('');

  const [toast, setToast] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 2500);
  };

  const handleSave = async (item: MenuItem) => {
    try {
      if (editingItem) {
        await updateItem(item.id, item);
        showToast('Product updated successfully ✓');
      } else {
        await addItem(item);
        showToast('Product added successfully ✓');
      }
      setEditingItem(null);
      setIsAdding(false);
    } catch (error) {
      showToast(`⚠️ ${error instanceof Error ? error.message : 'Failed to save product'}`);
      throw error;
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await deleteItem(id);
      setDeletingId(null);
      showToast('Product deleted');
    } catch (error) {
      showToast(`⚠️ ${error instanceof Error ? error.message : 'Failed to delete product'}`);
    }
  };

  const handleSaveCategory = async (cat: Category) => {
    try {
      if (editingCategory) {
        await updateCategory(cat.id, cat);
        showToast('Category updated successfully ✓');
      } else {
        await addCategory(cat);
        showToast('Category added successfully ✓');
      }
      setEditingCategory(null);
      setIsAddingCategory(false);
    } catch (error) {
      showToast(`⚠️ ${error instanceof Error ? error.message : 'Failed to save category'}`);
      throw error;
    }
  };

  const handleCategoryDeleteClick = (id: string) => {
    const productsInCat = items.filter(item => item.category === id);
    if (productsInCat.length > 0) {
      setCategoryDeleteWarning(id);
      const otherCats = categories.filter(c => c.id !== id && c.isActive);
      setMoveToCategoryId(otherCats[0]?.id || '');
    } else {
      setDeletingCategoryId(id);
    }
  };

  const handleConfirmDeleteCategory = async (id: string) => {
    try {
      await deleteCategory(id);
      setDeletingCategoryId(null);
      showToast('Category deleted ✓');
    } catch (error) {
      showToast(`⚠️ ${error instanceof Error ? error.message : 'Failed to delete category'}`);
    }
  };

  const handleMoveProductsAndDelete = async (sourceCatId: string, targetCatId: string) => {
    if (!targetCatId) {
      showToast('⚠️ No target category selected');
      return;
    }
    try {
      await deleteCategory(sourceCatId, targetCatId);
      setCategoryDeleteWarning(null);
      showToast('Products moved and category deleted ✓');
    } catch (error) {
      showToast(`⚠️ ${error instanceof Error ? error.message : 'Failed to move products'}`);
    }
  };

  const handleDeactivateCategory = async (id: string) => {
    try {
      await updateCategory(id, { isActive: false });
      setCategoryDeleteWarning(null);
      showToast('Category deactivated ✓');
    } catch (error) {
      showToast(`⚠️ ${error instanceof Error ? error.message : 'Failed to update category'}`);
    }
  };

  const handleExport = () => {
    const json = exportData();
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `menu-data-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    showToast('Menu data exported ✓');
  };

  const handleImport = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = async (ev) => {
      const text = ev.target?.result as string;
      const ok = await importData(text);
      showToast(ok ? 'Menu data imported ✓' : 'Import failed — invalid JSON or server error');
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const handleMoveUp = async (index: number) => {
    if (index === 0) return;
    const arr = [...sorted];
    [arr[index - 1], arr[index]] = [arr[index], arr[index - 1]];
    try { await reorderItems(arr); } catch (error) { showToast(`⚠️ ${error instanceof Error ? error.message : 'Reorder failed'}`); }
  };

  const handleMoveDown = async (index: number) => {
    if (index >= sorted.length - 1) return;
    const arr = [...sorted];
    [arr[index], arr[index + 1]] = [arr[index + 1], arr[index]];
    try { await reorderItems(arr); } catch (error) { showToast(`⚠️ ${error instanceof Error ? error.message : 'Reorder failed'}`); }
  };

  const handleMoveCategoryUp = async (index: number) => {
    if (index === 0) return;
    const arr = [...sortedCategories];
    [arr[index - 1], arr[index]] = [arr[index], arr[index - 1]];
    try { await reorderCategories(arr); } catch (error) { showToast(`⚠️ ${error instanceof Error ? error.message : 'Reorder failed'}`); }
  };

  const handleMoveCategoryDown = async (index: number) => {
    if (index >= sortedCategories.length - 1) return;
    const arr = [...sortedCategories];
    [arr[index], arr[index + 1]] = [arr[index + 1], arr[index]];
    try { await reorderCategories(arr); } catch (error) { showToast(`⚠️ ${error instanceof Error ? error.message : 'Reorder failed'}`); }
  };

  const sorted = [...items].sort((a, b) => a.order - b.order);
  const sortedCategories = [...categories].sort((a, b) => a.order - b.order);
  const getCategoryName = (id: string) => categories.find(c => c.id === id)?.english || id;

  return (
    <div className="admin-layout">
      {/* Top Bar */}
      <div className="admin-topbar">
        <div className="admin-topbar-title">Admin Panel</div>
        <div className="admin-topbar-actions">
          <button className="admin-btn" onClick={onLogout}><LogOut size={14} /></button>
        </div>
      </div>

      <div className="admin-content">
        {/* Navigation Tabs */}
        <div className="admin-tabs" style={{ display: 'flex', gap: '16px', borderBottom: '1px solid rgba(0,0,0,0.06)', marginBottom: '20px', paddingBottom: '8px' }}>
          <button
            className={`admin-tab-btn ${activeTab === 'products' ? 'active' : ''}`}
            onClick={() => setActiveTab('products')}
            style={{
              background: 'none', border: 'none', padding: '8px 4px', fontSize: '14px', fontWeight: activeTab === 'products' ? '600' : '400',
              color: activeTab === 'products' ? 'var(--black)' : 'var(--stone)', cursor: 'pointer', borderBottom: activeTab === 'products' ? '2px solid var(--black)' : '2px solid transparent',
              transition: 'all 0.2s ease', position: 'relative', bottom: '-9px'
            }}
          >
            Products ({items.length})
          </button>
          <button
            className={`admin-tab-btn ${activeTab === 'categories' ? 'active' : ''}`}
            onClick={() => setActiveTab('categories')}
            style={{
              background: 'none', border: 'none', padding: '8px 4px', fontSize: '14px', fontWeight: activeTab === 'categories' ? '600' : '400',
              color: activeTab === 'categories' ? 'var(--black)' : 'var(--stone)', cursor: 'pointer', borderBottom: activeTab === 'categories' ? '2px solid var(--black)' : '2px solid transparent',
              transition: 'all 0.2s ease', position: 'relative', bottom: '-9px'
            }}
          >
            Categories ({categories.length})
          </button>
        </div>

        {/* Action bar */}
        <div className="admin-tools">
          {activeTab === 'products' ? (
            <button className="admin-btn admin-btn-primary" style={{ background: '#0A0A0A', color: '#fff', borderColor: '#0A0A0A' }} onClick={() => setIsAdding(true)}>
              <Plus size={14} style={{ marginRight: 4, verticalAlign: -2 }} /> Add Product
            </button>
          ) : (
            <button className="admin-btn admin-btn-primary" style={{ background: '#0A0A0A', color: '#fff', borderColor: '#0A0A0A' }} onClick={() => setIsAddingCategory(true)}>
              <Plus size={14} style={{ marginRight: 4, verticalAlign: -2 }} /> Add Category
            </button>
          )}
          <button className="admin-btn" style={{ color: '#0A0A0A', borderColor: 'rgba(0,0,0,0.15)' }} onClick={handleExport}>
            <Download size={14} style={{ marginRight: 4, verticalAlign: -2 }} /> Export JSON
          </button>
          <button className="admin-btn" style={{ color: '#0A0A0A', borderColor: 'rgba(0,0,0,0.15)' }} onClick={() => fileInputRef.current?.click()}>
            <Upload size={14} style={{ marginRight: 4, verticalAlign: -2 }} /> Import JSON
          </button>
          <input ref={fileInputRef} type="file" accept=".json" onChange={handleImport} style={{ display: 'none' }} />
          <button className="admin-btn admin-btn-danger" style={{ color: '#D4654A', borderColor: '#D4654A' }} onClick={async () => { try { await resetToDefaults(); showToast('Menu reset to defaults'); } catch (error) { showToast(`⚠️ ${error instanceof Error ? error.message : 'Reset failed'}`); } }}>
            <RotateCcw size={14} style={{ marginRight: 4, verticalAlign: -2 }} /> Reset
          </button>
        </div>

        {/* Products list */}
        {activeTab === 'products' && sorted.map((item, idx) => (
          <div key={item.id} className={`admin-item ${!item.available ? 'admin-unavailable' : ''}`}>
            {item.image ? (
              <img src={item.image} alt={item.english} className="admin-item-img" />
            ) : (
              <div className="admin-item-img" style={{
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                background: '#F5F1EC', fontSize: '20px',
              }}>
                ☕
              </div>
            )}
            <div className="admin-item-info">
              <div className="admin-item-name">{item.english}</div>
              <div className="admin-item-name-ar">{item.arabic}</div>
              <div className="admin-item-meta">
                <span>{item.price} QAR</span>
                <span>·</span>
                <span>{getCategoryName(item.category)}</span>
                {item.popular && <span>⭐</span>}
                {item.recommended && <span>👌</span>}
                {!item.available && <span style={{ color: '#D4654A' }}>Hidden</span>}
              </div>
            </div>
            <div className="admin-item-actions">
              <button className="admin-icon-btn" onClick={() => void handleMoveUp(idx)} title="Move up" disabled={idx === 0} style={{ opacity: idx === 0 ? 0.3 : 1 }}>↑</button>
              <button className="admin-icon-btn" onClick={() => void handleMoveDown(idx)} title="Move down" disabled={idx === sorted.length - 1} style={{ opacity: idx === sorted.length - 1 ? 0.3 : 1 }}>↓</button>
              <button
                className="admin-icon-btn"
                onClick={() => void updateItem(item.id, { available: !item.available }).catch(error => showToast(`⚠️ ${error.message}`))}
                title={item.available ? 'Hide' : 'Show'}
              >
                {item.available ? <Eye size={14} /> : <EyeOff size={14} />}
              </button>
              <button className="admin-icon-btn" onClick={() => setEditingItem(item)} title="Edit">
                <Edit2 size={14} />
              </button>
              <button className="admin-icon-btn danger" onClick={() => setDeletingId(item.id)} title="Delete">
                <Trash2 size={14} />
              </button>
            </div>
          </div>
        ))}

        {/* Categories list */}
        {activeTab === 'categories' && sortedCategories.map((cat, idx) => {
          const catProductsCount = items.filter(item => item.category === cat.id).length;
          return (
            <div key={cat.id} className={`admin-item ${!cat.isActive ? 'admin-unavailable' : ''}`}>
              {cat.image && cat.image.length > 0 ? (
                cat.image.startsWith('/') || cat.image.startsWith('http') ? (
                  <img src={cat.image} alt={cat.english} className="admin-item-img" />
                ) : (
                  <div className="admin-item-img" style={{
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    background: '#F5F1EC', fontSize: '20px',
                  }}>
                    {cat.image}
                  </div>
                )
              ) : (
                <div className="admin-item-img" style={{
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  background: '#F5F1EC', fontSize: '20px',
                }}>
                  📁
                </div>
              )}
              <div className="admin-item-info">
                <div className="admin-item-name">{cat.english}</div>
                <div className="admin-item-name-ar">{cat.arabic}</div>
                <div className="admin-item-meta">
                  <span>Order: {cat.order}</span>
                  <span>·</span>
                  <span>{catProductsCount} {catProductsCount === 1 ? 'item' : 'items'}</span>
                  <span>·</span>
                  <span style={{ color: cat.isActive ? '#5C7646' : '#D4654A', fontWeight: '500' }}>
                    {cat.isActive ? 'Active' : 'Disabled'}
                  </span>
                </div>
              </div>
              <div className="admin-item-actions">
                <button className="admin-icon-btn" onClick={() => void handleMoveCategoryUp(idx)} title="Move up" disabled={idx === 0} style={{ opacity: idx === 0 ? 0.3 : 1 }}>↑</button>
                <button className="admin-icon-btn" onClick={() => void handleMoveCategoryDown(idx)} title="Move down" disabled={idx === sortedCategories.length - 1} style={{ opacity: idx === sortedCategories.length - 1 ? 0.3 : 1 }}>↓</button>
                <button
                  className="admin-icon-btn"
                  onClick={() => void updateCategory(cat.id, { isActive: !cat.isActive }).catch(error => showToast(`⚠️ ${error.message}`))}
                  title={cat.isActive ? 'Disable' : 'Enable'}
                >
                  {cat.isActive ? <Eye size={14} /> : <EyeOff size={14} />}
                </button>
                <button className="admin-icon-btn" onClick={() => setEditingCategory(cat)} title="Edit">
                  <Edit2 size={14} />
                </button>
                <button className="admin-icon-btn danger" onClick={() => handleCategoryDeleteClick(cat.id)} title="Delete">
                  <Trash2 size={14} />
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {/* Edit/Add Product Form */}
      {(editingItem || isAdding) && (
        <AdminProductForm
          item={editingItem}
          categories={categories}
          onSave={handleSave}
          onClose={() => { setEditingItem(null); setIsAdding(false); }}
        />
      )}

      {/* Edit/Add Category Form */}
      {(editingCategory || isAddingCategory) && (
        <AdminCategoryForm
          category={editingCategory}
          categories={categories}
          onSave={handleSaveCategory}
          onClose={() => { setEditingCategory(null); setIsAddingCategory(false); }}
          showToast={showToast}
        />
      )}

      {/* Product Delete confirmation */}
      <AnimatePresence>
        {deletingId && (
          <motion.div
            className="confirm-overlay"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setDeletingId(null)}
          >
            <motion.div
              className="confirm-card"
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              onClick={e => e.stopPropagation()}
            >
              <div className="confirm-title">Delete Product?</div>
              <div className="confirm-text">This action cannot be undone.</div>
              <div className="confirm-actions">
                <button className="confirm-cancel" onClick={() => setDeletingId(null)}>Cancel</button>
                <button className="confirm-delete" onClick={() => void handleDelete(deletingId)}>Delete</button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Category Delete confirmation (Empty Category) */}
      <AnimatePresence>
        {deletingCategoryId && (
          <motion.div
            className="confirm-overlay"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setDeletingCategoryId(null)}
          >
            <motion.div
              className="confirm-card"
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              onClick={e => e.stopPropagation()}
            >
              <div className="confirm-title">Delete Category?</div>
              <div className="confirm-text">This action cannot be undone.</div>
              <div className="confirm-actions">
                <button className="confirm-cancel" onClick={() => setDeletingCategoryId(null)}>Cancel</button>
                <button className="confirm-delete" onClick={() => void handleConfirmDeleteCategory(deletingCategoryId)}>Delete</button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Category Deletion Warning (Contains products) */}
      <AnimatePresence>
        {categoryDeleteWarning && (
          <motion.div
            className="confirm-overlay"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setCategoryDeleteWarning(null)}
          >
            <motion.div
              className="confirm-card"
              style={{ maxWidth: '400px' }}
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              onClick={e => e.stopPropagation()}
            >
              <div className="confirm-title" style={{ color: '#D4654A' }}>⚠️ Category Contains Products</div>
              <div className="confirm-text" style={{ textAlign: 'left', marginBottom: '16px', fontSize: '13px', lineHeight: '1.6' }}>
                The category <strong>"{categories.find(c => c.id === categoryDeleteWarning)?.english}"</strong> has <strong>{items.filter(item => item.category === categoryDeleteWarning).length}</strong> products assigned to it.
                <br /><br />
                Please choose a safe action below:
              </div>
              
              {/* Option 1: Move Products */}
              <div style={{ marginBottom: '16px', padding: '12px', border: '1px solid rgba(0,0,0,0.06)', borderRadius: '10px', background: '#F5F1EC', textAlign: 'left' }}>
                <div style={{ fontSize: '12px', fontWeight: '600', marginBottom: '6px' }}>Option 1: Move Products & Delete</div>
                <div style={{ display: 'flex', gap: '8px' }}>
                  <select
                    className="admin-form-select"
                    style={{ padding: '6px 10px', fontSize: '12px', flex: 1, height: '32px' }}
                    value={moveToCategoryId}
                    onChange={e => setMoveToCategoryId(e.target.value)}
                  >
                    <option value="">Select target...</option>
                    {categories
                      .filter(c => c.id !== categoryDeleteWarning && c.isActive)
                      .map(c => (
                        <option key={c.id} value={c.id}>{c.english}</option>
                      ))}
                  </select>
                  <button
                    className="admin-btn admin-btn-primary"
                    style={{ padding: '6px 12px', background: 'var(--black)', fontSize: '11px', color: '#fff', border: 'none', borderRadius: '8px', cursor: 'pointer', height: '32px' }}
                    onClick={() => void handleMoveProductsAndDelete(categoryDeleteWarning, moveToCategoryId)}
                    disabled={!moveToCategoryId}
                  >
                    Move & Delete
                  </button>
                </div>
              </div>

              {/* Option 2: Mark Inactive */}
              <div style={{ marginBottom: '20px', padding: '12px', border: '1px solid rgba(0,0,0,0.06)', borderRadius: '10px', background: '#F5F1EC', textAlign: 'left' }}>
                <div style={{ fontSize: '12px', fontWeight: '600', marginBottom: '4px' }}>Option 2: Deactivate Category</div>
                <div style={{ fontSize: '11px', color: 'var(--stone)', marginBottom: '8px' }}>
                  Disable the category on the public menu but keep the products and category details.
                </div>
                <button
                  className="admin-btn"
                  style={{ width: '100%', padding: '8px', color: 'var(--black)', borderColor: 'rgba(0,0,0,0.15)', background: 'var(--white)', fontSize: '12px', border: '1px solid rgba(0,0,0,0.15)', borderRadius: '8px', cursor: 'pointer' }}
                  onClick={() => void handleDeactivateCategory(categoryDeleteWarning)}
                >
                  Mark as Inactive
                </button>
              </div>

              <div className="confirm-actions">
                <button className="confirm-cancel" style={{ width: '100%' }} onClick={() => setCategoryDeleteWarning(null)}>Cancel</button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Toast */}
      <AnimatePresence>
        {toast && (
          <motion.div
            className="toast"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 10 }}
          >
            {toast}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
