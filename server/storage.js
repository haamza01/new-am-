import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createClient } from '@supabase/supabase-js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const localUploadRoot = path.join(__dirname, 'uploads');
const bucket = process.env.SUPABASE_STORAGE_BUCKET || 'menu-images';

function supabaseClient() {
  if (!process.env.SUPABASE_URL || !process.env.SUPABASE_SERVICE_ROLE_KEY) return null;
  return createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

function safeExtension(file) {
  const byMime = { 'image/png': '.png', 'image/jpeg': '.jpg', 'image/webp': '.webp', 'image/svg+xml': '.svg' };
  return byMime[file.mimetype] || path.extname(file.originalname).toLowerCase() || '.bin';
}

export async function ensureStorage() {
  const supabase = supabaseClient();
  if (supabase) {
    const { data, error } = await supabase.storage.getBucket(bucket);
    if (error && error.message?.toLowerCase().includes('not found')) {
      const created = await supabase.storage.createBucket(bucket, { public: true, fileSizeLimit: 5 * 1024 * 1024, allowedMimeTypes: ['image/png','image/jpeg','image/webp','image/svg+xml'] });
      if (created.error) throw created.error;
    } else if (error) throw error;
    else if (!data.public) console.warn(`Supabase bucket "${bucket}" should be public so menu images can be displayed.`);
    return;
  }
  await fs.mkdir(localUploadRoot, { recursive: true });
  console.warn('Supabase Storage is not configured. Uploads will be saved locally for development only.');
}

export async function saveImage(file, folder) {
  const filename = `${Date.now()}-${crypto.randomUUID()}${safeExtension(file)}`;
  const objectPath = `${folder}/${filename}`;
  const supabase = supabaseClient();
  if (supabase) {
    const { error } = await supabase.storage.from(bucket).upload(objectPath, file.buffer, { contentType: file.mimetype, upsert: false, cacheControl: '31536000' });
    if (error) throw error;
    return supabase.storage.from(bucket).getPublicUrl(objectPath).data.publicUrl;
  }
  const directory = path.join(localUploadRoot, folder);
  await fs.mkdir(directory, { recursive: true });
  await fs.writeFile(path.join(directory, filename), file.buffer);
  return `/uploads/${objectPath}`;
}

export async function deleteImage(url) {
  if (!url || typeof url !== 'string') return;
  const supabase = supabaseClient();
  if (supabase) {
    const marker = `/storage/v1/object/public/${bucket}/`;
    const index = url.indexOf(marker);
    if (index < 0) return;
    const objectPath = decodeURIComponent(url.slice(index + marker.length));
    const { error } = await supabase.storage.from(bucket).remove([objectPath]);
    if (error) throw error;
    return;
  }
  if (!url.startsWith('/uploads/')) return;
  const relative = url.slice('/uploads/'.length);
  const resolved = path.resolve(localUploadRoot, relative);
  if (!resolved.startsWith(path.resolve(localUploadRoot))) return;
  await fs.rm(resolved, { force: true });
}

export { localUploadRoot };
