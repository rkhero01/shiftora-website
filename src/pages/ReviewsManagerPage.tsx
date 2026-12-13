import React, { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  Check,
  Copy,
  Download,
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
import type { CustomerReview, ReviewSource, ReviewsDataset } from '../types/reviews';
import {
  EMPTY_REVIEWS_DATASET,
  clearLocalDraftReviews,
  fetchPublishedReviews,
  loadActiveReviews,
  sanitizeGoogleSummary,
  sanitizeReviewsDataset,
  saveLocalDraftReviews,
} from '../services/reviewsStorage';

interface ReviewFormState {
  customerName: string;
  rating: 1 | 2 | 3 | 4 | 5;
  reviewText: string;
  location: string;
  reviewDate: string;
  source: '' | ReviewSource;
}

const INITIAL_FORM: ReviewFormState = {
  customerName: '',
  rating: 5,
  reviewText: '',
  location: '',
  reviewDate: '',
  source: 'Google',
};

export const ReviewsManagerPage: React.FC = () => {
  const [dataset, setDataset] = useState<ReviewsDataset>(EMPTY_REVIEWS_DATASET);
  const [isLocalDraft, setIsLocalDraft] = useState(false);
  const [form, setForm] = useState<ReviewFormState>(INITIAL_FORM);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  // Google summary form strings
  const [googleVerified, setGoogleVerified] = useState(false);
  const [googleRatingInput, setGoogleRatingInput] = useState('');
  const [googleCountInput, setGoogleCountInput] = useState('');
  const [googleProfileUrlInput, setGoogleProfileUrlInput] = useState('');

  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    document.title = 'Manage Genuine Customer Reviews | Shiftora Logistics';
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

  const handleSaveReview = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    setStatusMessage(null);

    const trimmedName = form.customerName.trim();
    const trimmedText = form.reviewText.trim();

    if (trimmedName.length < 2) {
      setFormError('Please enter the verified customer name (at least 2 characters).');
      return;
    }
    if (trimmedText.length < 10) {
      setFormError('Please enter the genuine customer review text (at least 10 characters).');
      return;
    }

    const nextReview: CustomerReview = {
      id: editingId ?? `rev-${Date.now()}`,
      customerName: trimmedName,
      rating: form.rating,
      reviewText: trimmedText,
      ...(form.location.trim() ? { location: form.location.trim() } : {}),
      ...(form.reviewDate.trim() ? { reviewDate: form.reviewDate.trim() } : {}),
      ...(form.source ? { source: form.source } : {}),
    };

    const nextReviews = editingId
      ? dataset.reviews.map((item) => (item.id === editingId ? nextReview : item))
      : [...dataset.reviews, nextReview];

    persistDraft(
      { ...dataset, reviews: nextReviews },
      editingId
        ? `Updated review from ${trimmedName}.`
        : `Added genuine review from ${trimmedName}.`
    );

    setForm(INITIAL_FORM);
    setEditingId(null);
  };

  const handleEditReview = (review: CustomerReview) => {
    setEditingId(review.id);
    setForm({
      customerName: review.customerName,
      rating: review.rating,
      reviewText: review.reviewText,
      location: review.location ?? '',
      reviewDate: review.reviewDate ?? '',
      source: review.source ?? '',
    });
    setFormError(null);
    setStatusMessage(null);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleDeleteReview = (id: string, name: string) => {
    const nextReviews = dataset.reviews.filter((item) => item.id !== id);
    if (editingId === id) {
      setEditingId(null);
      setForm(INITIAL_FORM);
    }
    persistDraft({ ...dataset, reviews: nextReviews }, `Removed review from ${name}.`);
  };

  const handleMoveReview = (index: number, direction: -1 | 1) => {
    const target = index + direction;
    if (target < 0 || target >= dataset.reviews.length) return;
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
        'Enter a valid verified rating (1.0–5.0) and total review count (at least 1) to display the Google rating badge.'
      );
      return;
    }

    persistDraft(
      { ...dataset, googleSummary: sanitized },
      sanitized.verified
        ? 'Saved verified Google Business Profile rating summary.'
        : 'Google rating badge disabled (hidden until verified data is entered).'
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
    setStatusMessage('Reverted local browser preview to published public/reviews.json.');
  };

  return (
    <main className="bg-slate-50 min-h-screen py-12">
      <Container>
        {/* Top Breadcrumb & Title */}
        <div className="mb-8 flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div>
            <Link
              to="/#customer-reviews"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-[#FF641A] transition-colors mb-2"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Back to Homepage Reviews Section</span>
            </Link>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
              Shiftora Logistics – Genuine Reviews Manager
            </h1>
            <p className="mt-1 text-sm text-slate-600">
              Add, edit, or reorder verified customer reviews (5–10 recommended for the automatic slider).
              Only add real customer feedback—never fabricated reviews.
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
                <span>Reset Preview</span>
              </button>
            )}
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
          {/* Left Column: Add/Edit Review Form + Google Summary */}
          <div className="lg:col-span-5 space-y-6">
            {/* Add / Edit Genuine Review Form */}
            <form
              onSubmit={handleSaveReview}
              className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 space-y-4"
            >
              <div className="flex items-center justify-between">
                <h2 className="text-base font-bold text-slate-900">
                  {editingId ? 'Edit Genuine Review' : 'Add Genuine Customer Review'}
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
                <div className="rounded-lg bg-red-50 border border-red-200 px-3 py-2 text-xs text-red-700">
                  {formError}
                </div>
              )}

              <div>
                <label htmlFor="rev-customer-name" className="block text-xs font-bold text-slate-700 mb-1">
                  Customer Name <span className="text-[#FF641A]">*</span>
                </label>
                <input
                  id="rev-customer-name"
                  type="text"
                  required
                  maxLength={80}
                  placeholder="Enter verified customer name"
                  value={form.customerName}
                  onChange={(e) => setForm({ ...form, customerName: e.target.value })}
                  className="w-full text-sm px-3.5 py-2 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-[#FF641A]"
                />
              </div>

              <div>
                <span className="block text-xs font-bold text-slate-700 mb-1.5">
                  Star Rating (1–5) <span className="text-[#FF641A]">*</span>
                </span>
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
                          starVal <= form.rating
                            ? 'fill-[#FF641A] text-[#FF641A]'
                            : 'text-slate-300'
                        }`}
                      />
                    </button>
                  ))}
                  <span className="ml-2 text-xs font-bold text-slate-600">{form.rating}.0 / 5</span>
                </div>
              </div>

              <div>
                <label htmlFor="rev-text" className="block text-xs font-bold text-slate-700 mb-1">
                  Customer Review <span className="text-[#FF641A]">*</span>
                </label>
                <textarea
                  id="rev-text"
                  required
                  rows={4}
                  maxLength={500}
                  placeholder="Paste or type the actual customer review text..."
                  value={form.reviewText}
                  onChange={(e) => setForm({ ...form, reviewText: e.target.value })}
                  className="w-full text-sm px-3.5 py-2 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-[#FF641A]"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label htmlFor="rev-location" className="block text-xs font-bold text-slate-700 mb-1">
                    Customer Location (Optional)
                  </label>
                  <input
                    id="rev-location"
                    type="text"
                    maxLength={80}
                    placeholder="e.g. Dwarka, Delhi"
                    value={form.location}
                    onChange={(e) => setForm({ ...form, location: e.target.value })}
                    className="w-full text-sm px-3.5 py-2 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-[#FF641A]"
                  />
                </div>
                <div>
                  <label htmlFor="rev-source" className="block text-xs font-bold text-slate-700 mb-1">
                    Source (Optional)
                  </label>
                  <select
                    id="rev-source"
                    value={form.source}
                    onChange={(e) => setForm({ ...form, source: e.target.value as '' | ReviewSource })}
                    className="w-full text-sm px-3 py-2 rounded-xl border border-slate-300 bg-white focus:outline-none focus:ring-2 focus:ring-[#FF641A]"
                  >
                    <option value="Google">Google</option>
                    <option value="Direct">Direct</option>
                    <option value="WhatsApp">WhatsApp</option>
                    <option value="">None</option>
                  </select>
                </div>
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

              <button
                type="submit"
                id="save-review-btn"
                className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#081426] hover:bg-slate-800 text-white text-sm font-semibold transition-colors cursor-pointer"
              >
                <Plus className="w-4 h-4 text-[#FF641A]" />
                <span>{editingId ? 'Update Review' : 'Add Genuine Review'}</span>
              </button>
            </form>

            {/* Verified Google Business Profile Summary Settings */}
            <form
              onSubmit={handleSaveGoogleSummary}
              className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 space-y-4"
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h2 className="text-base font-bold text-slate-900">
                    Verified Google Rating Badge (Optional)
                  </h2>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Only enable when real Google Business Profile rating &amp; review count are verified.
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
                Save Google Summary Settings
              </button>
            </form>
          </div>

          {/* Right Column: Current Reviews List & Publishing Instructions */}
          <div className="lg:col-span-7 space-y-6">
            <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6">
              <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
                <h2 className="text-base font-bold text-slate-900">
                  Configured Genuine Reviews ({dataset.reviews.length})
                </h2>
                <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-slate-100 text-slate-700">
                  Recommended: 5–10 reviews for automatic slider
                </span>
              </div>

              {dataset.reviews.length === 0 ? (
                <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50 p-8 text-center text-sm text-slate-500">
                  No genuine reviews added yet. Use the form on the left to add verified customer
                  reviews from Google Business Profile, WhatsApp, or email.
                </div>
              ) : (
                <div className="space-y-3 max-h-[540px] overflow-y-auto pr-1">
                  {dataset.reviews.map((rev, index) => (
                    <div
                      key={rev.id}
                      className="rounded-xl border border-slate-200 p-4 flex flex-col sm:flex-row sm:items-start justify-between gap-3 bg-slate-50/60"
                    >
                      <div className="space-y-1.5 min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-sm font-bold text-slate-900">{rev.customerName}</span>
                          <StarRating rating={rev.rating} size="sm" />
                          {rev.location && (
                            <span className="text-xs text-slate-500">&bull; {rev.location}</span>
                          )}
                          {rev.source && (
                            <span className="text-[10px] font-semibold uppercase px-2 py-0.5 rounded-full bg-slate-200 text-slate-700">
                              {rev.source}
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-slate-700 leading-relaxed">{rev.reviewText}</p>
                      </div>

                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => handleMoveReview(index, -1)}
                          disabled={index === 0}
                          aria-label="Move up"
                          className="p-1.5 rounded-lg border border-slate-200 bg-white text-slate-600 hover:text-slate-900 disabled:opacity-40 cursor-pointer"
                        >
                          <ArrowUp className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleMoveReview(index, 1)}
                          disabled={index === dataset.reviews.length - 1}
                          aria-label="Move down"
                          className="p-1.5 rounded-lg border border-slate-200 bg-white text-slate-600 hover:text-slate-900 disabled:opacity-40 cursor-pointer"
                        >
                          <ArrowDown className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleEditReview(rev)}
                          aria-label={`Edit review by ${rev.customerName}`}
                          className="p-1.5 rounded-lg border border-slate-200 bg-white text-slate-600 hover:text-[#FF641A] cursor-pointer"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteReview(rev.id, rev.customerName)}
                          aria-label={`Delete review by ${rev.customerName}`}
                          className="p-1.5 rounded-lg border border-red-200 bg-white text-red-600 hover:bg-red-50 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Publishing Guide */}
            <div className="rounded-2xl bg-[#081426] text-slate-200 p-5 text-xs space-y-2 border border-slate-800">
              <h3 className="text-sm font-bold text-white">How to Publish Reviews Permanently</h3>
              <ol className="list-decimal list-inside space-y-1 text-slate-300 leading-relaxed">
                <li>Add 5–10 genuine customer reviews above and verify the live slider preview below.</li>
                <li>Click <strong>Download reviews.json</strong> to save the updated JSON file.</li>
                <li>Replace <code className="text-amber-300 font-mono">public/reviews.json</code> in the website repository and push/deploy.</li>
              </ol>
            </div>
          </div>
        </div>
      </Container>

      {/* Live Preview of the Actual Auto-Sliding Section */}
      <div className="border-t border-slate-200 pt-8">
        <Container className="mb-4">
          <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
            Live Homepage Slider Preview
          </span>
        </Container>
        <CustomerReviewsSection datasetOverride={dataset} hideManageLink />
      </div>
    </main>
  );
};
