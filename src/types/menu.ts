export interface MenuItem {
  id: string;
  english: string;
  arabic: string;
  price: number;
  category: string;
  options: string[];
  flavors?: string[];
  description_en: string;
  description_ar: string;
  image?: string;
  popular: boolean;
  recommended: boolean;
  available: boolean;
  order: number;
}

export interface Category {
  id: string;
  english: string;
  arabic: string;
  order: number;
  image?: string;
  isActive: boolean;
}

export type LangMode = 'both' | 'en' | 'ar';

export interface MenuStore {
  items: MenuItem[];
  categories: Category[];
  loading: boolean;
  error: string | null;
  refresh: () => Promise<void>;
  addItem: (item: MenuItem) => Promise<void>;
  updateItem: (id: string, item: Partial<MenuItem>) => Promise<void>;
  deleteItem: (id: string) => Promise<void>;
  reorderItems: (items: MenuItem[]) => Promise<void>;
  reorderCategories: (categories: Category[]) => Promise<void>;
  addCategory: (category: Category) => Promise<void>;
  updateCategory: (id: string, category: Partial<Category>) => Promise<void>;
  deleteCategory: (id: string, moveToCategoryId?: string) => Promise<void>;
  exportData: () => string;
  importData: (json: string) => Promise<boolean>;
  resetToDefaults: () => Promise<void>;
}
