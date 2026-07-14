import { useCallback, useEffect, useState } from 'react';
import type { Category, MenuItem, MenuStore } from '../types/menu';
import { defaultCategories } from '../data/categories';
import { defaultMenuItems } from '../data/menuData';
import { api } from '../services/api';

export function useMenuStore(): MenuStore {
  const [items, setItems] = useState<MenuItem[]>(defaultMenuItems);
  const [categories, setCategories] = useState<Category[]>(defaultCategories);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    setLoading(true);
    try {
      const data = await api.getMenu();
      setItems(data.items);
      setCategories(data.categories);
      setError(null);
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : 'Could not load the menu.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { void refresh(); }, [refresh]);

  const addItem = useCallback(async (item: MenuItem) => {
    const created = await api.createItem(item);
    setItems(current => [...current, created]);
  }, []);

  const updateItem = useCallback(async (id: string, updates: Partial<MenuItem>) => {
    const updated = await api.updateItem(id, updates);
    setItems(current => current.map(item => item.id === id ? updated : item));
  }, []);

  const deleteItem = useCallback(async (id: string) => {
    await api.deleteItem(id);
    setItems(current => current.filter(item => item.id !== id));
  }, []);

  const reorderItems = useCallback(async (reordered: MenuItem[]) => {
    const previous = items;
    const optimistic = reordered.map((item, index) => ({ ...item, order: index }));
    setItems(optimistic);
    try {
      setItems(await api.reorderItems(optimistic));
    } catch (requestError) {
      setItems(previous);
      throw requestError;
    }
  }, [items]);

  const addCategory = useCallback(async (category: Category) => {
    const created = await api.createCategory(category);
    setCategories(current => [...current, created]);
  }, []);

  const updateCategory = useCallback(async (id: string, updates: Partial<Category>) => {
    const updated = await api.updateCategory(id, updates);
    setCategories(current => current.map(category => category.id === id ? updated : category));
  }, []);

  const deleteCategory = useCallback(async (id: string, moveToCategoryId?: string) => {
    await api.deleteCategory(id, moveToCategoryId);
    if (moveToCategoryId) {
      setItems(current => current.map(item => item.category === id ? { ...item, category: moveToCategoryId } : item));
    }
    setCategories(current => current.filter(category => category.id !== id));
  }, []);

  const reorderCategories = useCallback(async (reordered: Category[]) => {
    const previous = categories;
    const optimistic = reordered.map((category, index) => ({ ...category, order: index }));
    setCategories(optimistic);
    try {
      setCategories(await api.reorderCategories(optimistic));
    } catch (requestError) {
      setCategories(previous);
      throw requestError;
    }
  }, [categories]);

  const exportData = useCallback(() => JSON.stringify({ items, categories }, null, 2), [items, categories]);

  const importData = useCallback(async (json: string) => {
    try {
      const parsed = JSON.parse(json) as { items?: MenuItem[]; categories?: Category[] };
      if (!Array.isArray(parsed.items) || !Array.isArray(parsed.categories)) return false;
      const data = await api.importMenu({ items: parsed.items, categories: parsed.categories });
      setItems(data.items);
      setCategories(data.categories);
      return true;
    } catch {
      return false;
    }
  }, []);

  const resetToDefaults = useCallback(async () => {
    const data = await api.resetMenu();
    setItems(data.items);
    setCategories(data.categories);
  }, []);

  return {
    items, categories, loading, error, refresh,
    addItem, updateItem, deleteItem, reorderItems,
    addCategory, updateCategory, deleteCategory, reorderCategories,
    exportData, importData, resetToDefaults,
  };
}
