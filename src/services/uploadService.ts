import { API_BASE, getAdminToken } from './api';

export interface UploadValidationResult { valid: boolean; error?: string; }

export function validateImageFile(file: File, allowSvg = true): UploadValidationResult {
  const allowedTypes = allowSvg
    ? ['image/png', 'image/jpeg', 'image/jpg', 'image/webp', 'image/svg+xml']
    : ['image/png', 'image/jpeg', 'image/jpg', 'image/webp'];
  if (!allowedTypes.includes(file.type)) {
    return { valid: false, error: `Only ${allowSvg ? 'PNG, JPEG, JPG, WebP, and SVG' : 'PNG, JPEG, JPG, and WebP'} images are allowed.` };
  }
  if (file.size > 5 * 1024 * 1024) return { valid: false, error: 'File size exceeds the 5 MB limit.' };
  return { valid: true };
}

function uploadImage(file: File, endpoint: string, allowSvg: boolean, onProgress: (percent: number) => void): Promise<string> {
  return new Promise((resolve, reject) => {
    const validation = validateImageFile(file, allowSvg);
    if (!validation.valid) return reject(new Error(validation.error));
    const token = getAdminToken();
    if (!token) return reject(new Error('Admin session expired. Please sign in again.'));

    const formData = new FormData();
    formData.append('image', file);
    const xhr = new XMLHttpRequest();
    xhr.upload.addEventListener('progress', event => {
      if (event.lengthComputable) onProgress(Math.round((event.loaded / event.total) * 100));
    });
    xhr.addEventListener('load', () => {
      const data = (() => { try { return JSON.parse(xhr.responseText); } catch { return {}; } })();
      if (xhr.status >= 200 && xhr.status < 300 && data.url) resolve(data.url);
      else reject(new Error(data.error || `Image upload failed (${xhr.status})`));
    });
    xhr.addEventListener('error', () => reject(new Error('Could not reach the upload server.')));
    xhr.open('POST', `${API_BASE}${endpoint}`);
    xhr.setRequestHeader('Authorization', `Bearer ${token}`);
    xhr.send(formData);
  });
}

export const uploadCategoryImage = (file: File, onProgress: (percent: number) => void) =>
  uploadImage(file, '/api/upload/category-image', true, onProgress);

export const uploadProductImage = (file: File, onProgress: (percent: number) => void) =>
  uploadImage(file, '/api/upload/product-image', false, onProgress);

async function deleteImage(url: string, endpoint: string) {
  const token = getAdminToken();
  if (!token || !url) return;
  await fetch(`${API_BASE}${endpoint}`, {
    method: 'DELETE',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
    body: JSON.stringify({ url }),
  });
}

export const deleteCategoryImage = (url: string) => deleteImage(url, '/api/upload/category-image');
export const deleteProductImage = (url: string) => deleteImage(url, '/api/upload/product-image');
