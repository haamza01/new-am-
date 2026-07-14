import { useState, useEffect, useRef } from 'react';
import type { MenuItem, Category } from '../types/menu';
import { uploadProductImage, validateImageFile, deleteProductImage } from '../services/uploadService';

interface AdminProductFormProps {
  item: MenuItem | null; // null = adding new
  categories: Category[];
  onSave: (item: MenuItem) => Promise<void>;
  onClose: () => void;
}

const allOptions = ['Hot', 'Iced'];
const allFlavors = ['Classic', 'Vanilla', 'Strawberry', 'Peach', 'Passion Fruit', 'Caramel', 'Hazelnut'];

export default function AdminProductForm({ item, categories, onSave, onClose }: AdminProductFormProps) {
  const isEdit = !!item;
  const [form, setForm] = useState<MenuItem>({
    id: '',
    english: '',
    arabic: '',
    price: 0,
    category: categories[0]?.id || '',
    options: ['Hot'],
    flavors: [],
    description_en: '',
    description_ar: '',
    image: '',
    popular: false,
    recommended: false,
    available: true,
    order: 0,
  });

  // Image Upload states
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [uploadProgress, setUploadProgress] = useState<number | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [existingImage, setExistingImage] = useState('');
  const [isImageRemoved, setIsImageRemoved] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (item) {
      setForm({ ...item });
      setExistingImage(item.image || '');
      setIsImageRemoved(false);
      setSelectedFile(null);
      setErrorMsg(null);
      setPreviewUrl(null);
    } else {
      const firstActive = categories.find(c => c.isActive) || categories[0];
      setForm(prev => ({
        ...prev,
        id: `item-${Date.now()}`,
        category: firstActive?.id || '',
        order: 999,
        image: '',
      }));
      setExistingImage('');
      setIsImageRemoved(false);
      setSelectedFile(null);
      setErrorMsg(null);
      setPreviewUrl(null);
    }
  }, [item, categories]);

  // Clean up object URLs when unmounting or preview URL changes
  useEffect(() => {
    return () => {
      if (previewUrl) {
        URL.revokeObjectURL(previewUrl);
      }
    };
  }, [previewUrl]);

  const handleFileChange = (file: File) => {
    const validation = validateImageFile(file, false); // false = reject SVG
    if (!validation.valid) {
      setErrorMsg(validation.error || 'Invalid file format or size.');
      return;
    }

    setErrorMsg(null);
    if (previewUrl) {
      URL.revokeObjectURL(previewUrl);
    }

    setSelectedFile(file);
    setPreviewUrl(URL.createObjectURL(file));
    setIsImageRemoved(false);
  };

  const handleInputFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      handleFileChange(file);
    }
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = () => {
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) {
      handleFileChange(file);
    }
  };

  const handleRemoveImage = () => {
    if (window.confirm('Are you sure you want to remove the product image?')) {
      setSelectedFile(null);
      setPreviewUrl(null);
      setExistingImage('');
      setIsImageRemoved(true);
      setErrorMsg(null);
    }
  };

  const handleCancelNewImage = () => {
    setSelectedFile(null);
    if (previewUrl) {
      URL.revokeObjectURL(previewUrl);
      setPreviewUrl(null);
    }
    setIsImageRemoved(false);
    setErrorMsg(null);
  };

  const handleChange = (key: keyof MenuItem, value: unknown) => {
    setForm(prev => ({ ...prev, [key]: value }));
  };

  const toggleOption = (opt: string) => {
    const current = form.options;
    if (current.includes(opt)) {
      if (current.length > 1) handleChange('options', current.filter(o => o !== opt));
    } else {
      handleChange('options', [...current, opt]);
    }
  };

  const toggleFlavor = (f: string) => {
    const current = form.flavors || [];
    if (current.includes(f)) {
      handleChange('flavors', current.filter(x => x !== f));
    } else {
      handleChange('flavors', [...current, f]);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.english.trim() || !form.arabic.trim()) return;

    setIsUploading(true);
    let finalImageUrl = existingImage;

    // Handle Upload
    if (selectedFile) {
      setUploadProgress(0);
      try {
        finalImageUrl = await uploadProductImage(selectedFile, (pct) => {
          setUploadProgress(pct);
        });
      } catch (err: any) {
        setErrorMsg(err.message || 'Image upload failed');
        setIsUploading(false);
        setUploadProgress(null);
        return;
      }
    }

    try {
      await onSave({
        ...form,
        image: finalImageUrl,
      });

      if (selectedFile && existingImage && existingImage !== finalImageUrl) {
        await deleteProductImage(existingImage);
      }

      if (previewUrl) {
        URL.revokeObjectURL(previewUrl);
      }
    } catch {
      setErrorMsg('Failed to save product');
      setIsUploading(false);
      setUploadProgress(null);
      return;
    }

    setIsUploading(false);
    setUploadProgress(null);
  };

  // Determine what image source to display in preview
  const displayImage = previewUrl || (isImageRemoved ? null : existingImage || null);

  const formatFileSize = (bytes: number) => {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  };

  return (
    <div className="admin-form-overlay" onClick={onClose}>
      <div className="admin-form-card" onClick={e => e.stopPropagation()}>
        <div className="admin-form-title">{isEdit ? 'Edit Product' : 'Add New Product'}</div>
        <form onSubmit={handleSubmit}>

          {/* English Name */}
          <div className="admin-form-group">
            <label className="admin-form-label">English Name</label>
            <input
              className="admin-form-input"
              value={form.english}
              onChange={e => handleChange('english', e.target.value)}
              placeholder="e.g. Spanish Latte"
              required
              disabled={isUploading}
            />
          </div>

          {/* Arabic Name */}
          <div className="admin-form-group">
            <label className="admin-form-label">Arabic Name</label>
            <input
              className="admin-form-input admin-form-input-ar"
              value={form.arabic}
              onChange={e => handleChange('arabic', e.target.value)}
              placeholder="مثال: سبانيش لاتيه"
              required
              disabled={isUploading}
            />
          </div>

          {/* Price + Category */}
          <div className="admin-form-row">
            <div className="admin-form-group">
              <label className="admin-form-label">Price (QAR)</label>
              <input
                className="admin-form-input"
                type="number"
                min="0"
                step="1"
                value={form.price}
                onChange={e => handleChange('price', Number(e.target.value))}
                disabled={isUploading}
              />
            </div>
            <div className="admin-form-group">
              <label className="admin-form-label">Category</label>
              <select
                className="admin-form-select"
                value={form.category}
                onChange={e => handleChange('category', e.target.value)}
                disabled={isUploading}
              >
                {categories
                  .filter(c => c.isActive || c.id === form.category)
                  .map(c => (
                    <option key={c.id} value={c.id}>
                      {c.english} {!c.isActive && ' (Inactive)'}
                    </option>
                  ))}
              </select>
            </div>
          </div>

          {/* Options */}
          <div className="admin-form-group">
            <label className="admin-form-label">Options</label>
            <div className="admin-form-toggles">
              {allOptions.map(opt => (
                <button
                  key={opt}
                  type="button"
                  className={`admin-toggle ${form.options.includes(opt) ? 'active' : ''}`}
                  onClick={() => toggleOption(opt)}
                  disabled={isUploading}
                >
                  {opt === 'Hot' ? '🔥 ' : '❄️ '}{opt}
                </button>
              ))}
            </div>
          </div>

          {/* Flavors */}
          <div className="admin-form-group">
            <label className="admin-form-label">Flavors (optional)</label>
            <div className="admin-form-toggles">
              {allFlavors.map(f => (
                <button
                  key={f}
                  type="button"
                  className={`admin-toggle ${(form.flavors || []).includes(f) ? 'active' : ''}`}
                  onClick={() => toggleFlavor(f)}
                  disabled={isUploading}
                >
                  {f}
                </button>
              ))}
            </div>
          </div>

          {/* Descriptions */}
          <div className="admin-form-group">
            <label className="admin-form-label">English Description</label>
            <input
              className="admin-form-input"
              value={form.description_en}
              onChange={e => handleChange('description_en', e.target.value)}
              placeholder="Short description..."
              disabled={isUploading}
            />
          </div>
          <div className="admin-form-group">
            <label className="admin-form-label">Arabic Description</label>
            <input
              className="admin-form-input admin-form-input-ar"
              value={form.description_ar}
              onChange={e => handleChange('description_ar', e.target.value)}
              placeholder="وصف قصير..."
              disabled={isUploading}
            />
          </div>

          {/* ── Product Image Upload ── */}
          <div className="admin-form-group">
            <label className="admin-form-label">Product Image</label>

            {/* Hidden file input */}
            <input
              ref={fileInputRef}
              type="file"
              accept="image/png,image/jpeg,image/jpg,image/webp"
              style={{ display: 'none' }}
              onChange={handleInputFileChange}
            />

            {/* Preview state – image selected or existing image */}
            {displayImage ? (
              <div className="upload-preview-wrap" style={{ aspectRatio: '16/9', maxHeight: '220px' }}>
                <img
                  src={displayImage}
                  alt="Product preview"
                  style={{ width: '100%', height: '100%', objectFit: 'cover', borderRadius: '10px', display: 'block' }}
                />

                {/* Upload progress bar overlay */}
                {isUploading && uploadProgress !== null && (
                  <div className="upload-overlay-progress">
                    <div className="upload-progress-container" style={{ width: '85%' }}>
                      <div className="upload-progress-label">Uploading… {uploadProgress}%</div>
                      <div className="upload-progress-track">
                        <div
                          className="upload-progress-fill"
                          style={{ width: `${uploadProgress}%` }}
                        />
                      </div>
                    </div>
                  </div>
                )}

                {/* Image action buttons overlay */}
                {!isUploading && (
                  <div className="upload-preview-overlay">
                    <button
                      type="button"
                      className="upload-overlay-btn replace"
                      onClick={() => fileInputRef.current?.click()}
                    >
                      🔄 Replace
                    </button>
                    <button
                      type="button"
                      className="upload-overlay-btn remove"
                      onClick={handleRemoveImage}
                    >
                      🗑 Remove
                    </button>
                  </div>
                )}
              </div>
            ) : (
              /* Drop zone – no image selected */
              <div
                className={`upload-zone${isDragging ? ' dragging' : ''}`}
                onDragOver={handleDragOver}
                onDragLeave={handleDragLeave}
                onDrop={handleDrop}
                onClick={() => !isUploading && fileInputRef.current?.click()}
                style={{ cursor: isUploading ? 'not-allowed' : 'pointer', minHeight: '140px' }}
              >
                <div className="upload-zone-icon">🖼️</div>
                <div className="upload-zone-title">
                  {isDragging ? 'Drop your image here' : 'Upload Product Image'}
                </div>
                <div className="upload-zone-sub">
                  Drag & drop or click to browse · PNG, JPG, WebP · Max 5 MB
                </div>
              </div>
            )}

            {/* File info row – show when a new file is staged */}
            {selectedFile && !isUploading && (
              <div className="upload-file-info">
                <span className="upload-file-name">📎 {selectedFile.name}</span>
                <span className="upload-file-size">{formatFileSize(selectedFile.size)}</span>
                <button
                  type="button"
                  className="upload-cancel-link"
                  onClick={handleCancelNewImage}
                >
                  ✕ Cancel
                </button>
              </div>
            )}

            {/* Uploading spinner row */}
            {isUploading && (
              <div className="upload-status-row">
                <span className="upload-spinner" />
                <span style={{ color: 'var(--text-muted, #aaa)', fontSize: '0.82rem' }}>
                  Uploading image, please wait…
                </span>
              </div>
            )}

            {/* Validation / upload error */}
            {errorMsg && (
              <div className="upload-error-box">
                <span>⚠️ {errorMsg}</span>
                <button type="button" className="upload-error-dismiss" onClick={() => setErrorMsg(null)}>✕</button>
              </div>
            )}
          </div>

          {/* Toggles / Flags */}
          <div className="admin-form-group">
            <label className="admin-form-label">Flags</label>
            <div className="admin-form-toggles">
              <button
                type="button"
                className={`admin-toggle ${form.popular ? 'active' : ''}`}
                onClick={() => handleChange('popular', !form.popular)}
                disabled={isUploading}
              >
                ⭐ Popular
              </button>
              <button
                type="button"
                className={`admin-toggle ${form.recommended ? 'active' : ''}`}
                onClick={() => handleChange('recommended', !form.recommended)}
                disabled={isUploading}
              >
                👌 Recommended
              </button>
              <button
                type="button"
                className={`admin-toggle ${form.available ? 'active' : ''}`}
                onClick={() => handleChange('available', !form.available)}
                disabled={isUploading}
              >
                {form.available ? '✅ Available' : '🚫 Hidden'}
              </button>
            </div>
          </div>

          <div className="admin-form-actions">
            <button type="button" className="admin-cancel-btn" onClick={onClose} disabled={isUploading}>
              Cancel
            </button>
            <button type="submit" className="admin-save-btn" disabled={isUploading}>
              {isUploading
                ? (uploadProgress !== null ? `Uploading ${uploadProgress}%…` : 'Saving…')
                : (isEdit ? 'Save Changes' : 'Add Product')}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
