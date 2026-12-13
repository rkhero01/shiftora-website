import React, { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  Check,
  CheckCircle2,
  Copy,
  Download,
  Eye,
  EyeOff,
  Pencil,
  Plus,
  RotateCcw,
  ShieldCheck,
  Star,
  Trash2,
  Upload,
} from 'lucide-react';
import { Container } from '../components/common/Container';
import { CustomerReviewsSection, StarRating } from '../components/home/CustomerReviewsSection';
import type { CustomerReview, ReviewSource, ReviewStatus, ReviewsDataset } from '../types/reviews';
import { DEFAULT_REVIEWS_DATASET } from '../config/reviewsData';
import {
  clearLocalDraftReviews,
  fetchPublishedReviews,
  getPublishedPublicReviews,
  loadActiveReviews,
  sanitizeGoogleSummary,
  sanitizeReviewsDataset,
  saveLocalDraftReviews,
} from '../services/reviewsStorage';

interface ReviewFormState {
  category: string;
  customerName: string;
  rating: 1 | 2 | 3 | 4 | 5 | null;
  reviewText: string;
  location: string;
  reviewDate: string;
  source: '' | ReviewSource;
  status: ReviewStatus;
}

const INITIAL_FORM: ReviewFormState = {
  category: '',
  customerName: '',
  rating: null,
  reviewText: '',
  location: '',
  reviewDate: '',
  source: '',
  status: 'published',
};

type FilterTab = 'all' | 'published' | 'draft';

export const ReviewsManagerPage: React.FC = () => {
  const [dataset, setDataset] = useState<ReviewsDataset>(DEFAULT_REVIEWS_DATASET);
  const [isLocalDraft, setIsLocalDraft] = useState(false);
  const [form, setForm] = useState<ReviewFormState>(INITIAL_FORM);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [filterTab, setFilterTab] = useState<FilterTab>('all');
  const [formError, setFormError] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  // Optional verified Google summary form strings (off by default)
  const [googleVerified, setGoogleVerified] = useState(false);
  const [googleRatingInput, setGoogleRatingInput] = useState('');
  const [googleCountInput, setGoogleCountInput] = useState('');
  const [googleProfileUrlInput, setGoogleProfileUrlInput] = useState('');

  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    document.title = 'Edit Customer Reviews | Shiftora Logistics';
    window.scrollTo(0, 0);

    loadActiveReviews().then(({ dataset: loaded, isLocalDraft: draft }) => {
      setDataset(loaded);
      setIsLocalDraft(draft);
      setGoogleVerified(loaded.googleSummary.verified);
      setGoogleRatingInput(
        loaded.googleSummary.averageRating !== null
          ? String(loaded.googleSummary.averageRating)
          : ''
      );
      setGoogleCountInput(
        loaded.googleSummary.totalReviews !== null
          ? String(loaded.googleSummary.totalReviews)
          : ''
      );
      setGoogleProfileUrlInput(loaded.googleSummary.profileUrl || '');
    });
  }, []);

  const persistDraft = (nextDataset: ReviewsDataset, notice?: string) => {
    const clean = sanitizeReviewsDataset(nextDataset);
    setDataset(clean);
    saveLocalDraftReviews(clean);
    setIsLocalDraft(true);
    if (notice) {
      setStatusMessage(notice);
    }
  };

  const publishedCount = getPublishedPublicReviews(dataset.reviews).length;
  const hiddenCount = dataset.reviews.length - publishedCount;

  const filteredReviews = dataset.reviews.filter((rev) => {
    if (filterTab === 'published') return rev.status === 'published';
    if (filterTab === 'draft') return rev.status !== 'published';
    return true;
  });

  const handleSaveReview = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    setStatusMessage(null);

    const trimmedCategory = form.category.trim();
    const trimmedName = form.customerName.trim();
    const trimmedText = form.reviewText.trim();

    if (trimmedCategory.length < 2) {
      setFormError('Please enter a review title (e.g., Household Shifting).');
      return;
    }
    if (trimmedText.length < 10) {
      setFormError('Please enter the review text (at least 10 characters).');
      return;
    }

    const nextReview: CustomerReview = {
      id: editingId ?? `review-${Date.now()}`,
      category: trimmedCategory,
      customerName: trimmedName,
      rating: form.rating,
      reviewText: trimmedText,
      ...(form.location.trim() ? { location: form.location.trim() } : {}),
      ...(form.reviewDate.trim() ? { reviewDate: form.reviewDate.trim() } : {}),
      ...(form.source ? { source: form.source } : {}),
      status: form.status,
      ...(trimmedName.length === 0 ? { isSampleDraft: true } : {}),
    };

    const nextReviews = editingId
      ? dataset.reviews.map((item) => (item.id === editingId ? nextReview : item))
      : [...dataset.reviews, nextReview];

    persistDraft(
      { ...dataset, reviews: nextReviews },
      editingId
        ? `Updated review "${trimmedCategory}".`
        : `Added review "${trimmedCategory}".`
    );

    setForm(INITIAL_FORM);
    setEditingId(null);
  };

  const handleEditReview = (review: CustomerReview) => {
    setEditingId(review.id);
    setForm({
      category: review.category,
      customerName: review.customerName,
      rating: review.rating,
      reviewText: review.reviewText,
      location: review.location ?? '',
      reviewDate: review.reviewDate ?? '',
      source: review.source ?? '',
      status: review.status,
    });
    setFormError(null);
    setStatusMessage(null);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleToggleVisibility = (review: CustomerReview) => {
    const nextStatus: ReviewStatus = review.status === 'published' ? 'draft' : 'published';
    const nextReviews = dataset.reviews.map((item) =>
      item.id === review.id ? { ...item, status: nextStatus } : item
    );
    persistDraft(
      { ...dataset, reviews: nextReviews },
      nextStatus === 'published'
        ? `"${review.category}" is now visible in the homepage slider.`
        : `"${review.category}" is now hidden from the homepage slider.`
    );
  };

  const handleDeleteReview = (review: CustomerReview) => {
    const nextReviews = dataset.reviews.filter((item) => item.id !== review.id);
    if (editingId === review.id) {
      setEditingId(null);
      setForm(INITIAL_FORM);
    }
    persistDraft({ ...dataset, reviews: nextReviews }, `Deleted review "${review.category}".`);
  };

  const handleMoveReview = (id: string, direction: -1 | 1) => {
    const index = dataset.reviews.findIndex((item) => item.id === id);
    const target = index + direction;
    if (index < 0 || target < 0 || target >= dataset.reviews.length) return;
    const nextReviews = [...dataset.reviews];
    const [moved] = nextReviews.splice(index, 1);
    nextReviews.splice(target, 0, moved);
    persistDraft({ ...dataset, reviews: nextReviews }, 'Updated review order.');
  };

  const handleSaveGoogleSummary = (e: React.FormEvent) => {
    e.preventDefault();
    setStatusMessage(null);

    const sanitized = sanitizeGoogleSummary({
      verified: googleVerified,
      averageRating: googleRatingInput ? Number(googleRatingInput) : null,
      totalReviews: googleCountInput ? Number(googleCountInput) : null,
      profileUrl: googleProfileUrlInput,
    });

    if (googleVerified && !sanitized.verified) {
      setStatusMessage(
        'Enter a valid verified rating (1.0–5.0) and total review count (at least 1) to display a verified Google rating.'
      );
      return;
    }

    persistDraft(
      { ...dataset, googleSummary: sanitized },
      sanitized.verified
        ? 'Saved verified Google Business Profile rating summary.'
        : 'Google rating badge kept hidden.'
    );
  };

  const handleDownloadJson = () => {
    const json = JSON.stringify(sanitizeReviewsDataset(dataset), null, 2);
    const blob = new Blob([json + '\n'], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'reviews.json';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    setStatusMessage(
      'Downloaded reviews.json. Replace public/reviews.json in your repository and rebuild/deploy to publish globally.'
    );
  };

  const handleCopyJson = async () => {
    const json = JSON.stringify(sanitizeReviewsDataset(dataset), null, 2);
    try {
      await navigator.clipboard.writeText(json);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setStatusMessage('Unable to copy automatically. Use Download reviews.json instead.');
    }
  };

  const handleImportJson = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      const clean = sanitizeReviewsDataset(parsed);
      persistDraft(clean, `Imported ${clean.reviews.length} reviews from ${file.name}.`);
      setGoogleVerified(clean.googleSummary.verified);
      setGoogleRatingInput(
        clean.googleSummary.averageRating !== null ? String(clean.googleSummary.averageRating) : ''
      );
      setGoogleCountInput(
        clean.googleSummary.totalReviews !== null ? String(clean.googleSummary.totalReviews) : ''
      );
      setGoogleProfileUrlInput(clean.googleSummary.profileUrl || '');
    } catch {
      setStatusMessage('Invalid JSON file. Please select a valid reviews.json file.');
    } finally {
      e.target.value = '';
    }
  };

  const handleResetLocalPreview = async () => {
    clearLocalDraftReviews();
    const published = await fetchPublishedReviews();
    setDataset(published);
    setIsLocalDraft(false);
    setGoogleVerified(published.googleSummary.verified);
    setGoogleRatingInput(
      published.googleSummary.averageRating !== null
        ? String(published.googleSummary.averageRating)
        : ''
    );
    setGoogleCountInput(
      published.googleSummary.totalReviews !== null
        ? String(published.googleSummary.totalReviews)
        : ''
    );
    setGoogleProfileUrlInput(published.googleSummary.profileUrl || '');
    setStatusMessage('Reverted local browser changes to published public/reviews.json.');
  };

  return (
    <main className="bg-slate-50 min-h-screen py-12">
      <Container>
        {/* Top Header */}
        <div className="mb-8 flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div>
            <Link
              to="/#customer-reviews"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-[#FF641A] transition-colors mb-2"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Back to Homepage Reviews Slider</span>
            </Link>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
              Shiftora Logistics – Customer Reviews Manager
            </h1>
            <p className="mt-1 text-sm text-slate-600">
              Edit any review title, review text, customer name, and actual 1–5 star rating, or
              export <code className="font-mono text-xs">reviews.json</code> to update{' '}
              <code className="font-mono text-xs">public/reviews.json</code> directly.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <input
              ref={fileInputRef}
              type="file"
              accept="application/json,.json"
              onChange={handleImportJson}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-300 bg-white hover:bg-slate-100 text-slate-700 text-xs font-semibold transition-colors cursor-pointer"
            >
              <Upload className="w-3.5 h-3.5" />
              <span>Import JSON</span>
            </button>
            <button
              type="button"
              onClick={handleCopyJson}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-300 bg-white hover:bg-slate-100 text-slate-700 text-xs font-semibold transition-colors cursor-pointer"
            >
              {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copied ? 'Copied' : 'Copy JSON'}</span>
            </button>
            <button
              type="button"
              onClick={handleDownloadJson}
              id="download-reviews-json-btn"
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#FF641A] hover:bg-orange-600 text-white text-xs font-semibold shadow-sm transition-colors cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Download reviews.json</span>
            </button>
            {isLocalDraft && (
              <button
                type="button"
                onClick={handleResetLocalPreview}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-red-200 bg-red-50 hover:bg-red-100 text-red-700 text-xs font-semibold transition-colors cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Reset Local</span>
              </button>
            )}
          </div>
        </div>

        {/* Summary KPI Strip */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-6">
          <div className="bg-white rounded-2xl border border-slate-200 p-4 flex items-center justify-between">
            <div>
              <span className="text-xs font-semibold text-slate-500">Total Reviews</span>
              <div className="text-2xl font-black text-slate-900">{dataset.reviews.length}</div>
            </div>
            <Star className="w-6 h-6 text-[#FF641A]" />
          </div>
          <div className="bg-white rounded-2xl border border-emerald-200 p-4 flex items-center justify-between">
            <div>
              <span className="text-xs font-semibold text-emerald-700">Visible in Slider</span>
              <div className="text-2xl font-black text-emerald-700">{publishedCount}</div>
            </div>
            <CheckCircle2 className="w-6 h-6 text-emerald-600" />
          </div>
          <div className="bg-white rounded-2xl border border-slate-200 p-4 flex items-center justify-between">
            <div>
              <span className="text-xs font-semibold text-slate-500">Hidden Drafts</span>
              <div className="text-2xl font-black text-slate-700">{hiddenCount}</div>
            </div>
            <EyeOff className="w-6 h-6 text-slate-400" />
          </div>
        </div>

        {/* Status Notification */}
        {statusMessage && (
          <div className="mb-6 rounded-xl bg-emerald-50 border border-emerald-200 px-4 py-3 text-xs sm:text-sm text-emerald-900 font-medium flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>{statusMessage}</span>
          </div>
        )}

        {/* Editor Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 mb-10">
          {/* Left Column: Edit / Add Form + Optional Verified Google Settings */}
          <div className="lg:col-span-5 space-y-6">
            <form
              onSubmit={handleSaveReview}
              className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 space-y-4"
            >
              <div className="flex items-center justify-between">
                <h2 className="text-base font-bold text-slate-900">
                  {editingId ? 'Edit Review' : 'Add New Review'}
                </h2>
                {editingId && (
                  <button
                    type="button"
                    onClick={() => {
                      setEditingId(null);
                      setForm(INITIAL_FORM);
                      setFormError(null);
                    }}
                    className="text-xs font-semibold text-slate-500 hover:text-slate-900 underline cursor-pointer"
                  >
                    Cancel Edit
                  </button>
                )}
              </div>

              {formError && (
                <div className="rounded-lg bg-amber-50 border border-amber-300 px-3 py-2 text-xs text-amber-900 font-medium">
                  {formError}
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label htmlFor="rev-category" className="block text-xs font-bold text-slate-700 mb-1">
                    Review Title <span className="text-[#FF641A]">*</span>
                  </label>
                  <input
                    id="rev-category"
                    type="text"
                    required
                    maxLength={60}
                    placeholder="e.g. Household Shifting"
                    value={form.category}
                    onChange={(e) => setForm({ ...form, category: e.target.value })}
                    className="w-full text-sm px-3.5 py-2 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-[#FF641A]"
                  />
                </div>

                <div>
                  <label htmlFor="rev-customer-name" className="block text-xs font-bold text-slate-700 mb-1">
                    Customer Name (Optional)
                  </label>
                  <input
                    id="rev-customer-name"
                    type="text"
                    maxLength={80}
                    placeholder="Add real customer name later"
                    value={form.customerName}
                    onChange={(e) => setForm({ ...form, customerName: e.target.value })}
                    className="w-full text-sm px-3.5 py-2 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-[#FF641A]"
                  />
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <span className="block text-xs font-bold text-slate-700">
                    Actual Star Rating (1–5, Optional)
                  </span>
                  {form.rating !== null && (
                    <button
                      type="button"
                      onClick={() => setForm({ ...form, rating: null })}
                      className="text-[11px] text-slate-500 hover:text-slate-800 underline cursor-pointer"
                    >
                      Clear rating
                    </button>
                  )}
                </div>
                <div className="flex items-center gap-1.5">
                  {([1, 2, 3, 4, 5] as const).map((starVal) => (
                    <button
                      key={starVal}
                      type="button"
                      onClick={() => setForm({ ...form, rating: starVal })}
                      aria-label={`Set rating to ${starVal} stars`}
                      className="p-1 rounded-lg hover:bg-amber-50 transition-colors cursor-pointer"
                    >
                      <Star
                        className={`w-6 h-6 ${
                          form.rating !== null && starVal <= form.rating
                            ? 'fill-[#FF641A] text-[#FF641A]'
                            : 'text-slate-300'
                        }`}
                      />
                    </button>
                  ))}
                  <span className="ml-2 text-xs font-bold text-slate-600">
                    {form.rating !== null ? `${form.rating}.0 / 5` : 'No rating set yet'}
                  </span>
                </div>
              </div>

              <div>
                <label htmlFor="rev-text" className="block text-xs font-bold text-slate-700 mb-1">
                  Review Text <span className="text-[#FF641A]">*</span>
                </label>
                <textarea
                  id="rev-text"
                  required
                  rows={4}
                  maxLength={500}
                  placeholder="Enter review text..."
                  value={form.reviewText}
                  onChange={(e) => setForm({ ...form, reviewText: e.target.value })}
                  className="w-full text-sm px-3.5 py-2 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-[#FF641A]"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label htmlFor="rev-location" className="block text-xs font-bold text-slate-700 mb-1">
                    Location (Optional)
                  </label>
                  <input
                    id="rev-location"
                    type="text"
                    maxLength={80}
                    placeholder="e.g. Delhi to Gurgaon"
                    value={form.location}
                    onChange={(e) => setForm({ ...form, location: e.target.value })}
                    className="w-full text-sm px-3.5 py-2 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-[#FF641A]"
                  />
                </div>
                <div>
                  <label htmlFor="rev-status" className="block text-xs font-bold text-slate-700 mb-1">
                    Visibility
                  </label>
                  <select
                    id="rev-status"
                    value={form.status}
                    onChange={(e) => setForm({ ...form, status: e.target.value as ReviewStatus })}
                    className="w-full text-sm px-3 py-2 rounded-xl border border-slate-300 bg-white focus:outline-none focus:ring-2 focus:ring-[#FF641A]"
                  >
                    <option value="published">Visible in Slider</option>
                    <option value="draft">Hidden Draft</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label htmlFor="rev-source" className="block text-xs font-bold text-slate-700 mb-1">
                    Source Tag (Optional)
                  </label>
                  <select
                    id="rev-source"
                    value={form.source}
                    onChange={(e) => setForm({ ...form, source: e.target.value as '' | ReviewSource })}
                    className="w-full text-sm px-3 py-2 rounded-xl border border-slate-300 bg-white focus:outline-none focus:ring-2 focus:ring-[#FF641A]"
                  >
                    <option value="">None (Recommended)</option>
                    <option value="Direct">Direct</option>
                    <option value="WhatsApp">WhatsApp</option>
                    <option value="Google">Verified Google</option>
                  </select>
                </div>
                <div>
                  <label htmlFor="rev-date" className="block text-xs font-bold text-slate-700 mb-1">
                    Review Date (Optional)
                  </label>
                  <input
                    id="rev-date"
                    type="text"
                    maxLength={30}
                    placeholder="e.g. Dec 2026"
                    value={form.reviewDate}
                    onChange={(e) => setForm({ ...form, reviewDate: e.target.value })}
                    className="w-full text-sm px-3.5 py-2 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-[#FF641A]"
                  />
                </div>
              </div>

              <button
                type="submit"
                id="save-review-btn"
                className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#081426] hover:bg-slate-800 text-white text-sm font-semibold transition-colors cursor-pointer"
              >
                <Plus className="w-4 h-4 text-[#FF641A]" />
                <span>{editingId ? 'Save Changes' : 'Add Review'}</span>
              </button>
            </form>

            {/* Optional Verified Google Summary Settings (off by default) */}
            <form
              onSubmit={handleSaveGoogleSummary}
              className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 space-y-4"
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h2 className="text-base font-bold text-slate-900">
                    Verified Google Rating (Optional)
                  </h2>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Keep disabled until you have a verified Google Business Profile rating.
                  </p>
                </div>
                <label className="inline-flex items-center gap-2 cursor-pointer shrink-0">
                  <input
                    type="checkbox"
                    checked={googleVerified}
                    onChange={(e) => setGoogleVerified(e.target.checked)}
                    className="w-4 h-4 accent-[#FF641A]"
                  />
                  <span className="text-xs font-semibold text-slate-700">Verified</span>
                </label>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="google-avg-rating" className="block text-xs font-bold text-slate-700 mb-1">
                    Google Rating (1–5)
                  </label>
                  <input
                    id="google-avg-rating"
                    type="number"
                    step="0.1"
                    min="1"
                    max="5"
                    disabled={!googleVerified}
                    placeholder="e.g. 4.8"
                    value={googleRatingInput}
                    onChange={(e) => setGoogleRatingInput(e.target.value)}
                    className="w-full text-sm px-3 py-2 rounded-xl border border-slate-300 disabled:bg-slate-100 disabled:text-slate-400"
                  />
                </div>
                <div>
                  <label htmlFor="google-total-reviews" className="block text-xs font-bold text-slate-700 mb-1">
                    Total Google Reviews
                  </label>
                  <input
                    id="google-total-reviews"
                    type="number"
                    step="1"
                    min="1"
                    disabled={!googleVerified}
                    placeholder="e.g. 42"
                    value={googleCountInput}
                    onChange={(e) => setGoogleCountInput(e.target.value)}
                    className="w-full text-sm px-3 py-2 rounded-xl border border-slate-300 disabled:bg-slate-100 disabled:text-slate-400"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="google-profile-url" className="block text-xs font-bold text-slate-700 mb-1">
                  Google Business Profile Link (Optional)
                </label>
                <input
                  id="google-profile-url"
                  type="url"
                  disabled={!googleVerified}
                  placeholder="https://g.page/r/..."
                  value={googleProfileUrlInput}
                  onChange={(e) => setGoogleProfileUrlInput(e.target.value)}
                  className="w-full text-sm px-3 py-2 rounded-xl border border-slate-300 disabled:bg-slate-100 disabled:text-slate-400"
                />
              </div>

              <button
                type="submit"
                className="w-full px-4 py-2 rounded-xl border border-slate-300 hover:border-[#FF641A] bg-slate-50 hover:bg-amber-50 text-slate-800 text-xs font-semibold transition-colors cursor-pointer"
              >
                Save Google Settings
              </button>
            </form>
          </div>

          {/* Right Column: Review List with Edit / Show-Hide / Delete */}
          <div className="lg:col-span-7 space-y-6">
            <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6">
              <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
                <h2 className="text-base font-bold text-slate-900">
                  Reviews List ({dataset.reviews.length})
                </h2>
                <div className="inline-flex rounded-xl bg-slate-100 p-1 text-xs font-semibold">
                  {(
                    [
                      ['all', `All (${dataset.reviews.length})`],
                      ['published', `Visible (${publishedCount})`],
                      ['draft', `Hidden (${hiddenCount})`],
                    ] as const
                  ).map(([tabKey, label]) => (
                    <button
                      key={tabKey}
                      type="button"
                      onClick={() => setFilterTab(tabKey)}
                      className={`px-3 py-1.5 rounded-lg transition-colors cursor-pointer ${
                        filterTab === tabKey
                          ? 'bg-white text-slate-900 shadow-sm'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-3 max-h-[600px] overflow-y-auto pr-1">
                {filteredReviews.map((rev) => {
                  const globalIdx = dataset.reviews.findIndex((r) => r.id === rev.id);
                  const isVisible = rev.status === 'published';

                  return (
                    <div
                      key={rev.id}
                      className={`rounded-xl border p-4 flex flex-col gap-3 ${
                        isVisible
                          ? 'border-slate-200 bg-white'
                          : 'border-amber-200 bg-amber-50/40'
                      }`}
                    >
                      <div className="space-y-1.5">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-sm font-extrabold text-[#081426]">
                            {rev.category}
                          </span>
                          <span
                            className={`text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full ${
                              isVisible
                                ? 'bg-emerald-100 text-emerald-800'
                                : 'bg-amber-100 text-amber-800'
                            }`}
                          >
                            {isVisible ? 'Visible' : 'Hidden'}
                          </span>
                          {rev.rating !== null ? (
                            <StarRating rating={rev.rating} size="sm" />
                          ) : (
                            <span className="text-[11px] text-slate-400">No rating set</span>
                          )}
                        </div>

                        <p className="text-xs sm:text-sm text-slate-700 leading-relaxed">
                          &ldquo;{rev.reviewText}&rdquo;
                        </p>

                        <div className="text-xs text-slate-500">
                          Customer:{' '}
                          <span className="font-semibold text-slate-700">
                            {rev.customerName.trim() || 'Not set yet (Demo content)'}
                          </span>
                          {rev.location && <span> &bull; {rev.location}</span>}
                        </div>
                      </div>

                      <div className="pt-2.5 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-2">
                          <button
                            type="button"
                            onClick={() => handleEditReview(rev)}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-300 bg-white hover:border-[#FF641A] hover:text-[#FF641A] text-slate-700 text-xs font-semibold transition-colors cursor-pointer"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                            <span>Edit</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => handleToggleVisibility(rev)}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold transition-colors cursor-pointer"
                          >
                            {isVisible ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                            <span>{isVisible ? 'Hide' : 'Show'}</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => handleDeleteReview(rev)}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-red-200 bg-white hover:bg-red-50 text-red-600 text-xs font-semibold transition-colors cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            <span>Delete</span>
                          </button>
                        </div>

                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => handleMoveReview(rev.id, -1)}
                            disabled={globalIdx <= 0}
                            aria-label="Move up"
                            className="p-1.5 rounded-lg border border-slate-200 bg-white text-slate-600 hover:text-slate-900 disabled:opacity-40 cursor-pointer"
                          >
                            <ArrowUp className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleMoveReview(rev.id, 1)}
                            disabled={globalIdx === dataset.reviews.length - 1}
                            aria-label="Move down"
                            className="p-1.5 rounded-lg border border-slate-200 bg-white text-slate-600 hover:text-slate-900 disabled:opacity-40 cursor-pointer"
                          >
                            <ArrowDown className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="rounded-2xl bg-[#081426] text-slate-200 p-5 text-xs space-y-2 border border-slate-800">
              <h3 className="text-sm font-bold text-white">Easy Future Editing Options</h3>
              <ul className="list-disc list-inside space-y-1 text-slate-300 leading-relaxed">
                <li>
                  <strong>Option 1 (Visual Admin):</strong> Edit any review here, add real customer
                  names and 1–5 star ratings, then click <strong>Download reviews.json</strong> and
                  replace <code className="text-amber-300 font-mono">public/reviews.json</code>.
                </li>
                <li>
                  <strong>Option 2 (Direct Data File):</strong> Edit{' '}
                  <code className="text-amber-300 font-mono">public/reviews.json</code> or{' '}
                  <code className="text-amber-300 font-mono">src/config/reviewsData.ts</code>{' '}
                  directly in the repository.
                </li>
              </ul>
            </div>
          </div>
        </div>
      </Container>

      {/* Live Homepage Slider Preview */}
      <div className="border-t border-slate-200 pt-8">
        <Container className="mb-4 flex items-center gap-2">
          <Eye className="w-4 h-4 text-[#FF641A]" />
          <span className="text-xs font-bold uppercase tracking-wider text-slate-700">
            Live Homepage Slider Preview ({publishedCount} Visible Cards)
          </span>
        </Container>

        <CustomerReviewsSection datasetOverride={dataset} hideManageLink />
      </div>
    </main>
  );
};
