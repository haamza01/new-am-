import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import pg from 'pg';

const { Pool } = pg;
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const defaultDataPath = path.join(__dirname, 'data', 'default-menu.json');
const localDataPath = path.join(__dirname, 'data', 'menu.local.json');

function normalizeData(data) {
  if (!data || !Array.isArray(data.items) || !Array.isArray(data.categories)) {
    throw badRequest('Menu data must contain items and categories arrays.');
  }
  const categoryIds = new Set();
  for (const category of data.categories) {
    if (!category?.id || !String(category.english || '').trim() || !String(category.arabic || '').trim()) {
      throw badRequest('Every category requires an ID, English name, and Arabic name.');
    }
    if (categoryIds.has(category.id)) throw conflict(`Duplicate category ID: ${category.id}`);
    categoryIds.add(category.id);
  }
  const itemIds = new Set();
  for (const item of data.items) {
    if (!item?.id || !String(item.english || '').trim() || !String(item.arabic || '').trim() || !item.category) {
      throw badRequest('Every product requires an ID, English name, Arabic name, and category.');
    }
    if (!Number.isFinite(Number(item.price)) || Number(item.price) < 0) throw badRequest(`Invalid price for product: ${item.id}`);
    if (itemIds.has(item.id)) throw conflict(`Duplicate product ID: ${item.id}`);
    itemIds.add(item.id);
  }
  return {
    items: data.items.map((item, index) => ({
      ...item,
      price: Number(item.price),
      options: Array.isArray(item.options) ? item.options : [],
      flavors: Array.isArray(item.flavors) ? item.flavors : [],
      popular: Boolean(item.popular),
      recommended: Boolean(item.recommended),
      available: item.available !== false,
      order: Number.isFinite(Number(item.order)) ? Number(item.order) : index,
      image: item.image || '',
    })),
    categories: data.categories.map((category, index) => ({
      ...category,
      image: category.image || '',
      isActive: category.isActive !== false,
      order: Number.isFinite(Number(category.order)) ? Number(category.order) : index,
    })),
  };
}

async function readDefaults() {
  return normalizeData(JSON.parse(await fs.readFile(defaultDataPath, 'utf8')));
}

class FileRepository {
  constructor() {
    this.data = null;
    this.writeQueue = Promise.resolve();
  }

  async init() {
    try {
      this.data = normalizeData(JSON.parse(await fs.readFile(localDataPath, 'utf8')));
    } catch {
      this.data = await readDefaults();
      await this.persist();
    }
    console.warn('DATABASE_URL is not set. Using local JSON storage for development only.');
  }

  async persist() {
    const snapshot = JSON.stringify(this.data, null, 2);
    this.writeQueue = this.writeQueue.then(() => fs.writeFile(localDataPath, snapshot));
    await this.writeQueue;
  }

  async getMenu() { return structuredClone(this.data); }

  async createItem(item) {
    if (this.data.items.some(x => x.id === item.id)) throw conflict('A product with this ID already exists.');
    if (!this.data.categories.some(x => x.id === item.category)) throw badRequest('Selected category does not exist.');
    const created = normalizeData({ items: [item], categories: [] }).items[0];
    this.data.items.push(created); await this.persist(); return created;
  }

  async updateItem(id, updates) {
    const index = this.data.items.findIndex(x => x.id === id);
    if (index < 0) throw notFound('Product not found.');
    if (updates.category && !this.data.categories.some(x => x.id === updates.category)) throw badRequest('Selected category does not exist.');
    this.data.items[index] = normalizeData({ items: [{ ...this.data.items[index], ...updates, id }], categories: [] }).items[0];
    await this.persist(); return this.data.items[index];
  }

  async deleteItem(id) {
    const before = this.data.items.length;
    this.data.items = this.data.items.filter(x => x.id !== id);
    if (before === this.data.items.length) throw notFound('Product not found.');
    await this.persist();
  }

  async reorderItems(ids) {
    const order = new Map(ids.map((id, index) => [id, index]));
    this.data.items = this.data.items.map(x => order.has(x.id) ? { ...x, order: order.get(x.id) } : x);
    await this.persist(); return this.data.items;
  }

  async createCategory(category) {
    if (this.data.categories.some(x => x.id === category.id)) throw conflict('A category with this ID already exists.');
    const created = normalizeData({ items: [], categories: [category] }).categories[0];
    this.data.categories.push(created); await this.persist(); return created;
  }

  async updateCategory(id, updates) {
    const index = this.data.categories.findIndex(x => x.id === id);
    if (index < 0) throw notFound('Category not found.');
    this.data.categories[index] = normalizeData({ items: [], categories: [{ ...this.data.categories[index], ...updates, id }] }).categories[0];
    await this.persist(); return this.data.categories[index];
  }

  async deleteCategory(id, moveTo) {
    const hasCategory = this.data.categories.some(x => x.id === id);
    if (!hasCategory) throw notFound('Category not found.');
    const related = this.data.items.filter(x => x.category === id);
    if (related.length && !moveTo) throw conflict('Category contains products.', { productCount: related.length });
    if (moveTo && !this.data.categories.some(x => x.id === moveTo && x.id !== id)) throw badRequest('Target category does not exist.');
    if (moveTo) this.data.items = this.data.items.map(x => x.category === id ? { ...x, category: moveTo } : x);
    this.data.categories = this.data.categories.filter(x => x.id !== id);
    await this.persist();
  }

  async reorderCategories(ids) {
    const order = new Map(ids.map((id, index) => [id, index]));
    this.data.categories = this.data.categories.map(x => order.has(x.id) ? { ...x, order: order.get(x.id) } : x);
    await this.persist(); return this.data.categories;
  }

  async replaceAll(data) { this.data = normalizeData(data); await this.persist(); return this.getMenu(); }
  async reset() { this.data = await readDefaults(); await this.persist(); return this.getMenu(); }
  async close() {}
}

class PostgresRepository {
  constructor(connectionString) {
    this.pool = new Pool({
      connectionString,
      ssl: process.env.DATABASE_SSL === 'false' ? false : { rejectUnauthorized: false },
      max: 10,
    });
  }

  async init() {
    await this.pool.query(`
      CREATE TABLE IF NOT EXISTS categories (
        id TEXT PRIMARY KEY,
        english TEXT NOT NULL,
        arabic TEXT NOT NULL,
        sort_order INTEGER NOT NULL DEFAULT 0,
        image TEXT NOT NULL DEFAULT '',
        is_active BOOLEAN NOT NULL DEFAULT TRUE,
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      );
      CREATE TABLE IF NOT EXISTS menu_items (
        id TEXT PRIMARY KEY,
        english TEXT NOT NULL,
        arabic TEXT NOT NULL,
        price NUMERIC(10,2) NOT NULL CHECK (price >= 0),
        category_id TEXT NOT NULL REFERENCES categories(id) ON UPDATE CASCADE ON DELETE RESTRICT,
        options JSONB NOT NULL DEFAULT '[]'::jsonb,
        flavors JSONB NOT NULL DEFAULT '[]'::jsonb,
        description_en TEXT NOT NULL DEFAULT '',
        description_ar TEXT NOT NULL DEFAULT '',
        image TEXT NOT NULL DEFAULT '',
        popular BOOLEAN NOT NULL DEFAULT FALSE,
        recommended BOOLEAN NOT NULL DEFAULT FALSE,
        available BOOLEAN NOT NULL DEFAULT TRUE,
        sort_order INTEGER NOT NULL DEFAULT 0,
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      );
      CREATE INDEX IF NOT EXISTS menu_items_category_idx ON menu_items(category_id);
      CREATE INDEX IF NOT EXISTS menu_items_order_idx ON menu_items(sort_order);
    `);
    const { rows } = await this.pool.query('SELECT COUNT(*)::int AS count FROM categories');
    if (rows[0].count === 0) await this.replaceAll(await readDefaults());
  }

  mapCategory(row) {
    return { id: row.id, english: row.english, arabic: row.arabic, order: row.sort_order, image: row.image, isActive: row.is_active };
  }
  mapItem(row) {
    return {
      id: row.id, english: row.english, arabic: row.arabic, price: Number(row.price), category: row.category_id,
      options: row.options || [], flavors: row.flavors || [], description_en: row.description_en, description_ar: row.description_ar,
      image: row.image, popular: row.popular, recommended: row.recommended, available: row.available, order: row.sort_order,
    };
  }

  async getMenu(client = this.pool) {
    const [categories, items] = await Promise.all([
      client.query('SELECT * FROM categories ORDER BY sort_order, english'),
      client.query('SELECT * FROM menu_items ORDER BY sort_order, english'),
    ]);
    return { categories: categories.rows.map(r => this.mapCategory(r)), items: items.rows.map(r => this.mapItem(r)) };
  }

  async createItem(item) {
    try {
      const { rows } = await this.pool.query(`INSERT INTO menu_items
        (id, english, arabic, price, category_id, options, flavors, description_en, description_ar, image, popular, recommended, available, sort_order)
        VALUES ($1,$2,$3,$4,$5,$6::jsonb,$7::jsonb,$8,$9,$10,$11,$12,$13,$14) RETURNING *`,
        [item.id,item.english,item.arabic,item.price,item.category,JSON.stringify(item.options||[]),JSON.stringify(item.flavors||[]),item.description_en||'',item.description_ar||'',item.image||'',!!item.popular,!!item.recommended,item.available!==false,item.order||0]);
      return this.mapItem(rows[0]);
    } catch (error) { throw translatePgError(error); }
  }

  async updateItem(id, updates) {
    const map = {
      english:'english', arabic:'arabic', price:'price', category:'category_id', options:'options', flavors:'flavors',
      description_en:'description_en', description_ar:'description_ar', image:'image', popular:'popular', recommended:'recommended', available:'available', order:'sort_order'
    };
    const entries = Object.entries(updates).filter(([key]) => map[key]);
    if (!entries.length) {
      const { rows } = await this.pool.query('SELECT * FROM menu_items WHERE id=$1', [id]);
      if (!rows[0]) throw notFound('Product not found.');
      return this.mapItem(rows[0]);
    }
    const values=[]; const sets=[];
    entries.forEach(([key,value],i)=>{ values.push(['options','flavors'].includes(key)?JSON.stringify(value||[]):value); sets.push(`${map[key]}=$${i+1}${['options','flavors'].includes(key)?'::jsonb':''}`); });
    values.push(id);
    try {
      const { rows } = await this.pool.query(`UPDATE menu_items SET ${sets.join(', ')}, updated_at=NOW() WHERE id=$${values.length} RETURNING *`, values);
      if (!rows[0]) throw notFound('Product not found.'); return this.mapItem(rows[0]);
    } catch (error) { throw translatePgError(error); }
  }

  async deleteItem(id) { const r=await this.pool.query('DELETE FROM menu_items WHERE id=$1',[id]); if(!r.rowCount) throw notFound('Product not found.'); }

  async reorderItems(ids) {
    const client=await this.pool.connect();
    try { await client.query('BEGIN'); for(let i=0;i<ids.length;i++) await client.query('UPDATE menu_items SET sort_order=$1,updated_at=NOW() WHERE id=$2',[i,ids[i]]); await client.query('COMMIT'); return (await this.getMenu()).items; }
    catch(e){ await client.query('ROLLBACK'); throw e; } finally{ client.release(); }
  }

  async createCategory(c) {
    try { const {rows}=await this.pool.query('INSERT INTO categories (id,english,arabic,sort_order,image,is_active) VALUES ($1,$2,$3,$4,$5,$6) RETURNING *',[c.id,c.english,c.arabic,c.order||0,c.image||'',c.isActive!==false]); return this.mapCategory(rows[0]); }
    catch(error){ throw translatePgError(error); }
  }

  async updateCategory(id, updates) {
    const map={english:'english',arabic:'arabic',order:'sort_order',image:'image',isActive:'is_active'};
    const entries=Object.entries(updates).filter(([key])=>map[key]);
    if(!entries.length){ const {rows}=await this.pool.query('SELECT * FROM categories WHERE id=$1',[id]); if(!rows[0]) throw notFound('Category not found.'); return this.mapCategory(rows[0]); }
    const values=[]; const sets=[]; entries.forEach(([k,v],i)=>{values.push(v);sets.push(`${map[k]}=$${i+1}`)}); values.push(id);
    const {rows}=await this.pool.query(`UPDATE categories SET ${sets.join(', ')},updated_at=NOW() WHERE id=$${values.length} RETURNING *`,values); if(!rows[0]) throw notFound('Category not found.'); return this.mapCategory(rows[0]);
  }

  async deleteCategory(id, moveTo) {
    const client=await this.pool.connect();
    try {
      await client.query('BEGIN');
      const count=(await client.query('SELECT COUNT(*)::int AS count FROM menu_items WHERE category_id=$1',[id])).rows[0].count;
      if(count && !moveTo) throw conflict('Category contains products.',{productCount:count});
      if(moveTo){ const target=await client.query('SELECT 1 FROM categories WHERE id=$1 AND id<>$2',[moveTo,id]); if(!target.rowCount) throw badRequest('Target category does not exist.'); await client.query('UPDATE menu_items SET category_id=$1,updated_at=NOW() WHERE category_id=$2',[moveTo,id]); }
      const deleted=await client.query('DELETE FROM categories WHERE id=$1',[id]); if(!deleted.rowCount) throw notFound('Category not found.');
      await client.query('COMMIT');
    } catch(e){ await client.query('ROLLBACK'); throw translatePgError(e); } finally{ client.release(); }
  }

  async reorderCategories(ids) {
    const client=await this.pool.connect();
    try { await client.query('BEGIN'); for(let i=0;i<ids.length;i++) await client.query('UPDATE categories SET sort_order=$1,updated_at=NOW() WHERE id=$2',[i,ids[i]]); await client.query('COMMIT'); return (await this.getMenu()).categories; }
    catch(e){ await client.query('ROLLBACK'); throw e; } finally{ client.release(); }
  }

  async replaceAll(data) {
    data=normalizeData(data); const client=await this.pool.connect();
    try {
      await client.query('BEGIN'); await client.query('DELETE FROM menu_items'); await client.query('DELETE FROM categories');
      for(const c of data.categories) await client.query('INSERT INTO categories(id,english,arabic,sort_order,image,is_active) VALUES($1,$2,$3,$4,$5,$6)',[c.id,c.english,c.arabic,c.order,c.image,c.isActive]);
      for(const i of data.items) await client.query(`INSERT INTO menu_items(id,english,arabic,price,category_id,options,flavors,description_en,description_ar,image,popular,recommended,available,sort_order) VALUES($1,$2,$3,$4,$5,$6::jsonb,$7::jsonb,$8,$9,$10,$11,$12,$13,$14)`,[i.id,i.english,i.arabic,i.price,i.category,JSON.stringify(i.options),JSON.stringify(i.flavors),i.description_en,i.description_ar,i.image,i.popular,i.recommended,i.available,i.order]);
      await client.query('COMMIT'); return this.getMenu();
    } catch(e){ await client.query('ROLLBACK'); throw translatePgError(e); } finally{ client.release(); }
  }
  async reset(){ return this.replaceAll(await readDefaults()); }
  async close(){ await this.pool.end(); }
}

function httpError(status, message, details) { const e=new Error(message); e.status=status; e.details=details; return e; }
function badRequest(m,d){return httpError(400,m,d)}
function notFound(m,d){return httpError(404,m,d)}
function conflict(m,d){return httpError(409,m,d)}
function translatePgError(error){
  if(error?.status) return error;
  if(error?.code==='23505') return conflict('An item with the same ID already exists.');
  if(error?.code==='23503') return badRequest('The selected category does not exist or is still in use.');
  if(error?.code==='23514') return badRequest('One or more values are invalid.');
  return error;
}

export async function createRepository() {
  const repository = process.env.DATABASE_URL ? new PostgresRepository(process.env.DATABASE_URL) : new FileRepository();
  await repository.init();
  return repository;
}
