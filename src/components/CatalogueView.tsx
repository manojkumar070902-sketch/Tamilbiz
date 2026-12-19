import { useState, useMemo, type ChangeEvent, type FormEvent } from 'react';
import { Plus, Pencil, Trash2, Upload, FileText, Image as ImageIcon, Search, X } from 'lucide-react';
import { authFetch } from '../lib/firebase';
import { compressImageFile } from '../lib/imageUtils';
import type { PrefillPayload, Product } from '../types';

interface CatalogueViewProps {
  products: Product[];
  onProductsChanged: (products: Product[]) => void;
  onGenerateAd: (payload: PrefillPayload) => void;
  onMakePoster: (payload: PrefillPayload) => void;
  onRefreshWorkspace: () => void;
}

export default function CatalogueView({
  products,
  onProductsChanged,
  onGenerateAd,
  onMakePoster,
  onRefreshWorkspace,
}: CatalogueViewProps) {
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('All');
  const [formOpen, setFormOpen] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);

  const [name, setName] = useState('');
  const [category, setCategory] = useState('General');
  const [description, setDescription] = useState('');
  const [price, setPrice] = useState('');
  const [offerPrice, setOfferPrice] = useState('');
  const [imageDataUrl, setImageDataUrl] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const categories = useMemo(() => {
    const set = new Set<string>(['All']);
    products.forEach((p) => {
      if (p.category) set.add(p.category);
    });
    return Array.from(set);
  }, [products]);

  const filtered = useMemo(() => {
    return products.filter((p) => {
      const matchCat = categoryFilter === 'All' || p.category === categoryFilter;
      const q = search.trim().toLowerCase();
      const matchSearch =
        !q ||
        p.name.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q) ||
        p.description.toLowerCase().includes(q);
      return matchCat && matchSearch;
    });
  }, [products, categoryFilter, search]);

  const resetForm = () => {
    setEditingId(null);
    setName('');
    setCategory('General');
    setDescription('');
    setPrice('');
    setOfferPrice('');
    setImageDataUrl('');
    setError('');
    setFormOpen(false);
  };

  const openEdit = (p: Product) => {
    setEditingId(p.id);
    setName(p.name);
    setCategory(p.category);
    setDescription(p.description);
    setPrice(p.price);
    setOfferPrice(p.offerPrice);
    setImageDataUrl(p.imageDataUrl);
    setError('');
    setFormOpen(true);
  };

  const handlePhotoUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError('');
    try {
      const dataUrl = await compressImageFile(file, 900, 0.82);
      setImageDataUrl(dataUrl);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not load image.');
    }
    e.target.value = '';
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setError('Product name is required.');
      return;
    }
    setSaving(true);
    setError('');
    try {
      const payload = {
        name: name.trim(),
        category: category.trim() || 'General',
        description: description.trim(),
        price: price.trim(),
        offerPrice: offerPrice.trim(),
        imageDataUrl,
      };
      const res = await authFetch(
        editingId ? `/api/products/${editingId}` : '/api/products',
        {
          method: editingId ? 'PATCH' : 'POST',
          body: JSON.stringify(payload),
        },
      );
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not save product.');
      if (editingId) {
        onProductsChanged(
          products.map((p) => (p.id === editingId ? data.product : p)),
        );
      } else {
        onProductsChanged([data.product, ...products]);
      }
      resetForm();
      onRefreshWorkspace();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save product.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: number) => {
    try {
      const res = await authFetch(`/api/products/${id}`, { method: 'DELETE' });
      if (res.ok) {
        onProductsChanged(products.filter((p) => p.id !== id));
        onRefreshWorkspace();
      }
    } catch {
      // ignore
    }
  };

  const inputClass =
    'w-full px-3.5 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-950 dark:text-white focus:border-violet-600 outline-none';

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-950 dark:text-white">
            Product Catalogue
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Save products once and launch AI advertisements or posters directly from your inventory.
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            resetForm();
            setFormOpen(true);
          }}
          className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-white bg-violet-700 hover:bg-violet-800 dark:bg-violet-600 dark:hover:bg-violet-500 rounded-lg cursor-pointer self-start"
        >
          <Plus className="w-4 h-4" />
          <span>Add Product</span>
        </button>
      </div>

      {/* Add / Edit Inline Form */}
      {formOpen && (
        <form
          onSubmit={handleSubmit}
          className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 space-y-4"
        >
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-slate-950 dark:text-white">
              {editingId ? 'Edit Product' : 'New Product'}
            </h2>
            <button
              type="button"
              onClick={resetForm}
              className="p-1.5 text-slate-500 hover:text-slate-900 dark:hover:text-white cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                Product Name
              </label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g., Filter Coffee Powder 500g"
                className={inputClass}
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                Category
              </label>
              <input
                type="text"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                placeholder="e.g., Groceries"
                className={inputClass}
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                Regular Price
              </label>
              <input
                type="text"
                value={price}
                onChange={(e) => setPrice(e.target.value)}
                placeholder="e.g., ₹320"
                className={inputClass}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                Offer Price (optional)
              </label>
              <input
                type="text"
                value={offerPrice}
                onChange={(e) => setOfferPrice(e.target.value)}
                placeholder="e.g., ₹279"
                className={inputClass}
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                Description
              </label>
              <input
                type="text"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Short factual product details"
                className={inputClass}
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-4">
            {imageDataUrl && (
              <img
                src={imageDataUrl}
                alt="Preview"
                className="w-14 h-14 rounded-lg object-cover border border-slate-200 dark:border-slate-700"
              />
            )}
            <label className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-semibold rounded-lg border border-slate-300 dark:border-slate-700 text-slate-800 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer">
              <Upload className="w-3.5 h-3.5" />
              <span>{imageDataUrl ? 'Change Photo' : 'Upload Photo'}</span>
              <input
                type="file"
                accept="image/png,image/jpeg,image/webp"
                onChange={handlePhotoUpload}
                className="hidden"
              />
            </label>
            {imageDataUrl && (
              <button
                type="button"
                onClick={() => setImageDataUrl('')}
                className="text-xs font-medium text-rose-600 hover:underline cursor-pointer"
              >
                Remove photo
              </button>
            )}
          </div>

          {error && <p className="text-xs font-medium text-rose-700 dark:text-rose-400">{error}</p>}

          <div className="flex items-center gap-3 pt-2">
            <button
              type="submit"
              disabled={saving}
              className="px-5 py-2 text-sm font-semibold text-white bg-slate-950 dark:bg-violet-600 rounded-lg hover:bg-slate-800 dark:hover:bg-violet-500 cursor-pointer disabled:opacity-60"
            >
              {saving ? 'Saving...' : editingId ? 'Update Product' : 'Save Product'}
            </button>
            <button
              type="button"
              onClick={resetForm}
              className="px-4 py-2 text-sm font-medium text-slate-600 dark:text-slate-300 hover:underline cursor-pointer"
            >
              Cancel
            </button>
          </div>
        </form>
      )}

      {/* Search & Category Filter */}
      {products.length > 0 && (
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="relative flex-1 max-w-sm">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search products..."
              className="w-full pl-9 pr-3.5 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-950 dark:text-white outline-none focus:border-violet-600"
            />
          </div>

          <div className="flex flex-wrap gap-1.5">
            {categories.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setCategoryFilter(cat)}
                className={`px-3 py-1.5 text-xs font-medium rounded-lg cursor-pointer transition-colors ${
                  categoryFilter === cat
                    ? 'bg-slate-950 dark:bg-violet-600 text-white'
                    : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Product Grid */}
      {filtered.length === 0 ? (
        <div className="rounded-xl bg-white dark:bg-slate-900 border border-dashed border-slate-300 dark:border-slate-700 p-10 text-center">
          <p className="text-base font-semibold text-slate-900 dark:text-white">
            {products.length === 0 ? 'Your catalogue is empty' : 'No matching products'}
          </p>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            {products.length === 0
              ? 'Add your first product with its exact price and photo to speed up ad and poster creation.'
              : 'Try clearing your search or selecting All categories.'}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {filtered.map((p) => (
            <div
              key={p.id}
              className="rounded-xl overflow-hidden bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 flex flex-col"
            >
              <div className="h-44 bg-slate-100 dark:bg-slate-950 flex items-center justify-center overflow-hidden">
                {p.imageDataUrl ? (
                  <img
                    src={p.imageDataUrl}
                    alt={p.name}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <span className="text-xs font-medium text-slate-400">No product photo</span>
                )}
              </div>
              <div className="p-5 flex-1 flex flex-col justify-between gap-4">
                <div>
                  <p className="text-xs text-slate-500 dark:text-slate-400">{p.category}</p>
                  <h3 className="mt-1 text-base font-bold text-slate-950 dark:text-white">
                    {p.name}
                  </h3>
                  {(p.price || p.offerPrice) && (
                    <div className="mt-2 flex items-center gap-2 font-mono tabular-nums text-sm">
                      {p.offerPrice ? (
                        <>
                          <span className="font-bold text-violet-700 dark:text-violet-400">
                            {p.offerPrice}
                          </span>
                          {p.price && (
                            <span className="text-slate-400 line-through text-xs">{p.price}</span>
                          )}
                        </>
                      ) : (
                        <span className="font-bold text-slate-900 dark:text-white">{p.price}</span>
                      )}
                    </div>
                  )}
                  {p.description && (
                    <p className="mt-2 text-xs text-slate-600 dark:text-slate-400 line-clamp-2">
                      {p.description}
                    </p>
                  )}
                </div>

                <div className="space-y-2 pt-3 border-t border-slate-100 dark:border-slate-800">
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        onGenerateAd({
                          productId: p.id,
                          productName: p.name,
                          productPrice: p.price,
                          offerDetails: p.offerPrice ? `Offer Price: ${p.offerPrice}` : '',
                          description: p.description,
                        })
                      }
                      className="inline-flex items-center justify-center gap-1.5 py-2 px-2.5 text-xs font-semibold rounded-lg bg-violet-700 hover:bg-violet-800 text-white cursor-pointer"
                    >
                      <FileText className="w-3.5 h-3.5" />
                      <span>Generate Ad</span>
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        onMakePoster({
                          productName: p.name,
                          productPrice: p.price,
                          offerDetails: p.offerPrice,
                          imageDataUrl: p.imageDataUrl,
                        })
                      }
                      className="inline-flex items-center justify-center gap-1.5 py-2 px-2.5 text-xs font-semibold rounded-lg bg-slate-950 dark:bg-slate-800 hover:bg-slate-800 text-white cursor-pointer"
                    >
                      <ImageIcon className="w-3.5 h-3.5" />
                      <span>Make Poster</span>
                    </button>
                  </div>

                  <div className="flex items-center justify-end gap-1">
                    <button
                      type="button"
                      onClick={() => openEdit(p)}
                      aria-label="Edit product"
                      className="p-1.5 text-slate-500 hover:text-slate-950 dark:hover:text-white cursor-pointer"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(p.id)}
                      aria-label="Delete product"
                      className="p-1.5 text-slate-500 hover:text-rose-600 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
