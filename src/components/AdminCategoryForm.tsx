import { useState, useEffect, useRef } from 'react';
import type { Category } from '../types/menu';
import { uploadCategoryImage, validateImageFile, deleteCategoryImage } from '../services/uploadService';

interface AdminCategoryFormProps {
  category: Category | null; // null = adding new
  categories: Category[];
  onSave: (category: Category) => Promise<void>;
  onClose: () => void;
  showToast: (msg: string) => void;
}

export default function AdminCategoryForm({
  category,
  categories,
  onSave,
  onClose,
  showToast,
}: AdminCategoryFormProps) {
  const isEdit = !!category;
  const [english, setEnglish] = useState('');
  const [arabic, setArabic] = useState('');
  const [order, setOrder] = useState(0);
  const [isActive, setIsActive] = useState(true);

  // File Upload states
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [uploadProgress, setUploadProgress] = useState<number | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [existingImage, setExistingImage] = useState('');
  const [isImageRemoved, setIsImageRemoved] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (category) {
      setEnglish(category.english);
      setArabic(category.arabic);
      setExistingImage(category.image || '');
      setOrder(category.order);
      setIsActive(category.isActive);
      setIsImageRemoved(false);
      setSelectedFile(null);
      setPreviewUrl(null);
    } else {
      setEnglish('');
      setArabic('');
      setExistingImage('');
      setOrder(categories.length);
      setIsActive(true);
      setIsImageRemoved(false);
      setSelectedFile(null);
      setPreviewUrl(null);
    }
  }, [category, categories]);

  // Clean up object URLs when unmounting or preview URL changes
  useEffect(() => {
    return () => {
      if (previewUrl) {
        URL.revokeObjectURL(previewUrl);
      }
    };
  }, [previewUrl]);

  const handleFileChange = (file: File) => {
    const validation = validateImageFile(file);
    if (!validation.valid) {
      showToast(`⚠️ ${validation.error}`);
      return;
    }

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
    if (window.confirm('Are you sure you want to remove the category image?')) {
      setSelectedFile(null);
      setPreviewUrl(null);
      setExistingImage('');
      setIsImageRemoved(true);
      showToast('Image removed');
    }
  };

  const handleCancelNewImage = () => {
    setSelectedFile(null);
    if (previewUrl) {
      URL.revokeObjectURL(previewUrl);
      setPreviewUrl(null);
    }
    setIsImageRemoved(false);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    const cleanEn = english.trim();
    const cleanAr = arabic.trim();

    if (!cleanEn) {
      showToast('⚠️ English name is required');
      return;
    }
    if (!cleanAr) {
      showToast('⚠️ Arabic name is required');
      return;
    }

    const duplicateEn = categories.some(
      c => c.id !== category?.id && c.english.trim().toLowerCase() === cleanEn.toLowerCase()
    );
    const duplicateAr = categories.some(
      c => c.id !== category?.id && c.arabic.trim() === cleanAr
    );

    if (duplicateEn) {
      showToast('⚠️ English category name already exists');
      return;
    }
    if (duplicateAr) {
      showToast('⚠️ Arabic category name already exists');
      return;
    }

    setIsUploading(true);
    let finalImageUrl = existingImage;

    // Handle Upload
    if (selectedFile) {
      setUploadProgress(0);
      try {
        finalImageUrl = await uploadCategoryImage(selectedFile, (pct) => {
          setUploadProgress(pct);
        });
        showToast('Image uploaded successfully ✓');
      } catch (err: any) {
        showToast(`⚠️ Upload failed: ${err.message || err}`);
        setIsUploading(false);
        setUploadProgress(null);
        return;
      }
    }

    let finalId = category?.id || '';
    if (!isEdit) {
      const slug = cleanEn
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/(^-|-$)/g, '');
      
      const checkId = (idCandidate: string): string => {
        if (categories.some(c => c.id === idCandidate)) {
          return `${idCandidate}-${Date.now().toString().slice(-4)}`;
        }
        return idCandidate;
      };
      
      finalId = checkId(slug || `cat-${Date.now()}`);
    }

    try {
      await onSave({
        id: finalId,
        english: cleanEn,
        arabic: cleanAr,
        image: finalImageUrl,
        order: Number(order),
        isActive,
      });
      if ((selectedFile || isImageRemoved) && existingImage && existingImage !== finalImageUrl) {
        await deleteCategoryImage(existingImage);
      }
      if (previewUrl) {
        URL.revokeObjectURL(previewUrl);
      }
    } catch {
      showToast('⚠️ Failed to save category');
      setIsUploading(false);
      setUploadProgress(null);
      return;
    }

    setIsUploading(false);
    setUploadProgress(null);
  };

  return (
    <div className="admin-form-overlay" onClick={onClose}>
      <div className="admin-form-card" onClick={e => e.stopPropagation()}>
        <div className="admin-form-title">
          {isEdit ? 'Edit Category' : 'Add New Category'}
        </div>
        <form onSubmit={handleSubmit}>
          {/* English Name */}
          <div className="admin-form-group">
            <label className="admin-form-label">English Name</label>
            <input
              className="admin-form-input"
              value={english}
              onChange={e => setEnglish(e.target.value)}
              placeholder="e.g. Desserts"
              required
              disabled={isUploading}
            />
          </div>

          {/* Arabic Name */}
          <div className="admin-form-group">
            <label className="admin-form-label">Arabic Name</label>
            <input
              className="admin-form-input admin-form-input-ar"
              value={arabic}
              onChange={e => setArabic(e.target.value)}
              placeholder="مثال: الحلويات"
              required
              disabled={isUploading}
            />
          </div>

          {/* Category Image Upload */}
          <div className="admin-form-group">
            <label className="admin-form-label">Category Image</label>
            
            <input
              type="file"
              ref={fileInputRef}
              accept="image/png,image/jpeg,image/webp,image/svg+xml"
              onChange={handleInputFileChange}
              style={{ display: 'none' }}
              disabled={isUploading}
            />

            {(previewUrl || (existingImage && !isImageRemoved)) ? (
              <div style={{ textAlign: 'center' }}>
                <div className="upload-preview-wrap">
                  <img
                    src={previewUrl || existingImage}
                    alt="Category Preview"
                    className="upload-preview-img"
                  />
                  <div className="upload-preview-overlay">
                    <button
                      type="button"
                      className="upload-action-btn replace"
                      onClick={() => fileInputRef.current?.click()}
                      disabled={isUploading}
                    >
                      Replace
                    </button>
                    <button
                      type="button"
                      className="upload-action-btn remove"
                      onClick={handleRemoveImage}
                      disabled={isUploading}
                    >
                      Remove
                    </button>
                  </div>
                </div>
                
                {selectedFile && (
                  <div style={{ marginTop: '8px' }}>
                    <span style={{ fontSize: '12px', color: 'var(--stone)', marginRight: '8px' }}>
                      New: {selectedFile.name.slice(0, 15)}... ({Math.round(selectedFile.size / 1024)} KB)
                    </span>
                    <button
                      type="button"
                      style={{
                        background: 'none',
                        border: 'none',
                        color: '#D4654A',
                        fontSize: '11px',
                        fontWeight: '600',
                        cursor: 'pointer',
                        textDecoration: 'underline'
                      }}
                      onClick={handleCancelNewImage}
                      disabled={isUploading}
                    >
                      Cancel Change
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <div
                className={`upload-zone ${isDragging ? 'dragging' : ''}`}
                onClick={() => fileInputRef.current?.click()}
                onDragOver={handleDragOver}
                onDragLeave={handleDragLeave}
                onDrop={handleDrop}
              >
                <div className="upload-icon">📁</div>
                <div className="upload-text">Drag & drop your image here, or browse</div>
                <div className="upload-subtext">Supports PNG, JPG, JPEG, WebP, SVG (max 5MB)</div>
              </div>
            )}

            {isUploading && uploadProgress !== null && (
              <div>
                <div className="upload-progress-container">
                  <div className="upload-progress-fill" style={{ width: `${uploadProgress}%` }} />
                </div>
                <div className="upload-status-text">
                  Uploading image: {uploadProgress}%
                </div>
              </div>
            )}
          </div>

          {/* Display Order */}
          <div className="admin-form-group">
            <label className="admin-form-label">Display Order</label>
            <input
              className="admin-form-input"
              type="number"
              min="0"
              value={order}
              onChange={e => setOrder(Number(e.target.value))}
              required
              disabled={isUploading}
            />
          </div>

          {/* Status */}
          <div className="admin-form-group">
            <label className="admin-form-label">Status</label>
            <div className="admin-form-toggles">
              <button
                type="button"
                className={`admin-toggle ${isActive ? 'active' : ''}`}
                onClick={() => setIsActive(true)}
                disabled={isUploading}
              >
                ✅ Active
              </button>
              <button
                type="button"
                className={`admin-toggle ${!isActive ? 'active' : ''}`}
                onClick={() => setIsActive(false)}
                disabled={isUploading}
              >
                🚫 Inactive / Disabled
              </button>
            </div>
          </div>

          <div className="admin-form-actions">
            <button type="button" className="admin-cancel-btn" onClick={onClose} disabled={isUploading}>
              Cancel
            </button>
            <button type="submit" className="admin-save-btn" disabled={isUploading}>
              {isEdit ? 'Save Changes' : 'Add Category'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
