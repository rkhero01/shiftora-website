import React, { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  Download,
  Eye,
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
import {
  EMPTY_REVIEWS_DATASET,
  clearLocalDraftReviews,
  fetchPublishedReviews,
  getApprovedPublicReviews,
  isEligibleForPublicDisplay,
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
  status: 'draft',
};

type FilterTab = 'all' | 'draft' | 'approved';
type PreviewMode = 'public' | 'demo';

export const ReviewsManagerPage: React.FC = () => {
  const [dataset, setDataset] = useState<ReviewsDataset>(EMPTY_REVIEWS_DATASET);
  const [isLocalDraft, setIsLocalDraft] = useState(false);
  const [form, setForm] = useState<ReviewFormState>(INITIAL_FORM);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [filterTab, setFilterTab] = useState<FilterTab>('all');
  const [previewMode, setPreviewMode] = useState<PreviewMode>('demo');
  const [formError, setFormError] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  // Verified Google summary form strings (disabled by default)
  const [googleVerified, setGoogleVerified] = useState(false);
  const [googleRatingInput, setGoogleRatingInput] = useState('');
  const [googleCountInput, setGoogleCountInput] = useState('');
  const [googleProfileUrlInput, setGoogleProfileUrlInput] = useState('');

  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    document.title = 'Customer Reviews Admin & Drafts | Shiftora Logistics';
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

  const approvedCount = getApprovedPublicReviews(dataset.reviews).length;
  const draftCount = dataset.reviews.length - approvedCount;

  const filteredReviews = dataset.reviews.filter((rev) => {
    if (filterTab === 'approved') return rev.status === 'approved';
    if (filterTab === 'draft') return rev.status !== 'approved';
    return true;
  });

  const handleSaveReview = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    setStatusMessage(null);

    const trimmedName = form.customerName.trim();
    const trimmedText = form.reviewText.trim();
    const trimmedCategory = form.category.trim();

    if (trimmedText.length < 10) {
      setFormError('Please enter the review text (at least 10 characters).');
      return;
    }

    if (form.status === 'approved') {
      if (trimmedName.length < 2) {
        setFormError(
          'Enter the verified customer name (at least 2 characters) before approving this review for the public website.'
        );
        return;
      }
      if (form.rating === null) {
        setFormError(
          'Select the customer’s actual star rating (1–5 stars) before approving this review for the public website.'
        );
        return;
      }
    }

    const nextReview: CustomerReview = {
      id: editingId ?? `rev-${Date.now()}`,
      ...(trimmedCategory ? { category: trimmedCategory } : {}),
      customerName: trimmedName,
      rating: form.rating,
      reviewText: trimmedText,
      ...(form.location.trim() ? { location: form.location.trim() } : {}),
      ...(form.reviewDate.trim() ? { reviewDate: form.reviewDate.trim() } : {}),
      ...(form.source ? { source: form.source } : {}),
      status: form.status,
      ...(form.status === 'draft' && !trimmedName ? { isSampleDraft: true } : {}),
    };

    const nextReviews = editingId
      ? dataset.reviews.map((item) => (item.id === editingId ? nextReview : item))
      : [...dataset.reviews, nextReview];

    persistDraft(
      { ...dataset, reviews: nextReviews },
      form.status === 'approved'
        ? `Approved and saved review from ${trimmedName} (visible on public website).`
        : editingId
        ? `Saved draft updates${trimmedCategory ? ` (${trimmedCategory})` : ''}.`
        : 'Added new draft review (not published until approved).'
    );

    setForm(INITIAL_FORM);
    setEditingId(null);
  };

  const handleEditReview = (review: CustomerReview, promptForApproval = false) => {
    setEditingId(review.id);
    setForm({
      category: review.category ?? '',
      customerName: review.customerName,
      rating: review.rating,
      reviewText: review.reviewText,
      location: review.location ?? '',
      reviewDate: review.reviewDate ?? '',
      source: review.source ?? '',
      status: promptForApproval ? 'approved' : review.status,
    });
    setStatusMessage(null);
    setFormError(
      promptForApproval
        ? 'Enter the verified customer name and actual star rating (1–5), then click "Save & Approve Review" to publish.'
        : null
    );
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleToggleApproval = (review: CustomerReview) => {
    setFormError(null);
    setStatusMessage(null);

    if (review.status === 'approved') {
      const nextReviews = dataset.reviews.map((item) =>
        item.id === review.id ? { ...item, status: 'draft' as ReviewStatus } : item
      );
      persistDraft(
        { ...dataset, reviews: nextReviews },
        `Moved "${review.customerName || review.category || 'review'}" back to Draft (hidden from public website).`
      );
      return;
    }

    // Attempting to approve directly: verify real customer name and actual star rating exist
    const candidate: CustomerReview = { ...review, status: 'approved', isSampleDraft: false };
    if (!isEligibleForPublicDisplay(candidate)) {
      handleEditReview(review, true);
      return;
    }

    const nextReviews = dataset.reviews.map((item) =>
      item.id === review.id ? candidate : item
    );
    persistDraft(
      { ...dataset, reviews: nextReviews },
      `Approved review from ${review.customerName} — now visible on the public website.`
    );
  };

  const handleDeleteReview = (review: CustomerReview) => {
    const label = review.customerName.trim() || review.category || review.id;
    const nextReviews = dataset.reviews.filter((item) => item.id !== review.id);
    if (editingId === review.id) {
      setEditingId(null);
      setForm(INITIAL_FORM);
    }
    persistDraft({ ...dataset, reviews: nextReviews }, `Deleted review "${label}".`);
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
        : 'Google rating badge kept hidden (no unverified Google ratings displayed).'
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
              <span>Back to Homepage Reviews Section</span>
            </Link>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
              Shiftora Logistics – Customer Reviews Admin
            </h1>
            <p className="mt-1 text-sm text-slate-600">
              Edit, approve, or delete review drafts. Only <strong>Approved</strong> reviews with a
              verified customer name and actual star rating appear on the public website.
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
              <span className="text-xs font-semibold text-emerald-700">Approved (Live on Site)</span>
              <div className="text-2xl font-black text-emerald-700">{approvedCount}</div>
            </div>
            <CheckCircle2 className="w-6 h-6 text-emerald-600" />
          </div>
          <div className="bg-white rounded-2xl border border-amber-200 p-4 flex items-center justify-between">
            <div>
              <span className="text-xs font-semibold text-amber-700">Sample / Pending Drafts</span>
              <div className="text-2xl font-black text-amber-700">{draftCount}</div>
            </div>
            <Clock className="w-6 h-6 text-amber-600" />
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
                  {editingId ? 'Edit Review & Approval' : 'Add New Customer Review'}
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
                  <label htmlFor="rev-customer-name" className="block text-xs font-bold text-slate-700 mb-1">
                    Customer Name {form.status === 'approved' && <span className="text-[#FF641A]">*</span>}
                  </label>
                  <input
                    id="rev-customer-name"
                    type="text"
                    maxLength={80}
                    placeholder="Verified customer name"
                    value={form.customerName}
                    onChange={(e) => setForm({ ...form, customerName: e.target.value })}
                    className="w-full text-sm px-3.5 py-2 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-[#FF641A]"
                  />
                </div>

                <div>
                  <label htmlFor="rev-category" className="block text-xs font-bold text-slate-700 mb-1">
                    Service / Topic Label
                  </label>
                  <input
                    id="rev-category"
                    type="text"
                    maxLength={60}
                    placeholder="e.g. Household Shifting"
                    value={form.category}
                    onChange={(e) => setForm({ ...form, category: e.target.value })}
                    className="w-full text-sm px-3.5 py-2 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-[#FF641A]"
                  />
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <span className="block text-xs font-bold text-slate-700">
                    Actual Star Rating (1–5) {form.status === 'approved' && <span className="text-[#FF641A]">*</span>}
                  </span>
                  {form.rating !== null && form.status === 'draft' && (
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
                    {form.rating !== null ? `${form.rating}.0 / 5` : 'Not rated yet'}
                  </span>
                </div>
              </div>

              <div>
                <label htmlFor="rev-text" className="block text-xs font-bold text-slate-700 mb-1">
                  Customer Review Text <span className="text-[#FF641A]">*</span>
                </label>
                <textarea
                  id="rev-text"
                  required
                  rows={4}
                  maxLength={500}
                  placeholder="Enter or edit review text..."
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
                  <label htmlFor="rev-status" className="block text-xs font-bold text-slate-700 mb-1">
                    Publication Status
                  </label>
                  <select
                    id="rev-status"
                    value={form.status}
                    onChange={(e) => setForm({ ...form, status: e.target.value as ReviewStatus })}
                    className="w-full text-sm px-3 py-2 rounded-xl border border-slate-300 bg-white focus:outline-none focus:ring-2 focus:ring-[#FF641A]"
                  >
                    <option value="draft">Draft (Hidden from Public)</option>
                    <option value="approved">Approved (Live on Website)</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label htmlFor="rev-source" className="block text-xs font-bold text-slate-700 mb-1">
                    Verified Source (Optional)
                  </label>
                  <select
                    id="rev-source"
                    value={form.source}
                    onChange={(e) => setForm({ ...form, source: e.target.value as '' | ReviewSource })}
                    className="w-full text-sm px-3 py-2 rounded-xl border border-slate-300 bg-white focus:outline-none focus:ring-2 focus:ring-[#FF641A]"
                  >
                    <option value="">None (No badge)</option>
                    <option value="Direct">Direct Customer</option>
                    <option value="WhatsApp">WhatsApp</option>
                    <option value="Google">Verified Google Review</option>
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
                {form.status === 'approved' ? (
                  <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                ) : (
                  <Plus className="w-4 h-4 text-[#FF641A]" />
                )}
                <span>
                  {editingId
                    ? form.status === 'approved'
                      ? 'Save & Approve Review'
                      : 'Update Draft Review'
                    : form.status === 'approved'
                    ? 'Add & Approve Review'
                    : 'Save as Draft'}
                </span>
              </button>
            </form>

            {/* Optional Verified Google Summary Settings (Hidden until verified) */}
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
                    Leave disabled unless you have a verified Google Business Profile rating.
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
                Save Google Rating Settings
              </button>
            </form>
          </div>

          {/* Right Column: Review List with Edit / Approve / Delete */}
          <div className="lg:col-span-7 space-y-6">
            <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6">
              <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
                <h2 className="text-base font-bold text-slate-900">
                  Manage Reviews &amp; Sample Drafts
                </h2>
                <div className="inline-flex rounded-xl bg-slate-100 p-1 text-xs font-semibold">
                  {(
                    [
                      ['all', `All (${dataset.reviews.length})`],
                      ['draft', `Drafts (${draftCount})`],
                      ['approved', `Approved (${approvedCount})`],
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

              {filteredReviews.length === 0 ? (
                <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50 p-8 text-center text-sm text-slate-500">
                  No reviews in this filter tab.
                </div>
              ) : (
                <div className="space-y-3 max-h-[600px] overflow-y-auto pr-1">
                  {filteredReviews.map((rev) => {
                    const globalIdx = dataset.reviews.findIndex((r) => r.id === rev.id);
                    const isApproved = rev.status === 'approved';

                    return (
                      <div
                        key={rev.id}
                        className={`rounded-xl border p-4 flex flex-col gap-3 ${
                          isApproved
                            ? 'border-emerald-200 bg-emerald-50/35'
                            : 'border-amber-200 bg-amber-50/30'
                        }`}
                      >
                        <div className="flex flex-wrap items-start justify-between gap-2">
                          <div className="space-y-1 min-w-0 flex-1">
                            <div className="flex flex-wrap items-center gap-2">
                              <span
                                className={`inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full ${
                                  isApproved
                                    ? 'bg-emerald-100 text-emerald-800'
                                    : 'bg-amber-100 text-amber-800'
                                }`}
                              >
                                {isApproved ? (
                                  <>
                                    <CheckCircle2 className="w-3 h-3" />
                                    Approved • Live
                                  </>
                                ) : (
                                  <>
                                    <Clock className="w-3 h-3" />
                                    Sample Draft • Pending Approval
                                  </>
                                )}
                              </span>

                              {rev.category && (
                                <span className="text-[11px] font-semibold text-[#FF641A] bg-orange-50 border border-orange-200 px-2 py-0.5 rounded-md">
                                  {rev.category}
                                </span>
                              )}

                              {rev.rating !== null ? (
                                <StarRating rating={rev.rating} size="sm" />
                              ) : (
                                <span className="text-[11px] text-slate-500 italic">
                                  Rating pending
                                </span>
                              )}
                            </div>

                            <div className="text-sm font-bold text-slate-900">
                              {rev.customerName.trim() || (
                                <span className="text-slate-500 font-medium italic">
                                  Customer name pending approval
                                </span>
                              )}
                              {rev.location && (
                                <span className="text-xs font-normal text-slate-500">
                                  {' '}
                                  &bull; {rev.location}
                                </span>
                              )}
                            </div>

                            <p className="text-xs sm:text-sm text-slate-700 leading-relaxed">
                              &ldquo;{rev.reviewText}&rdquo;
                            </p>
                          </div>
                        </div>

                        {/* Action Bar: Approve/Unapprove, Edit, Reorder, Delete */}
                        <div className="pt-2.5 border-t border-slate-200/70 flex flex-wrap items-center justify-between gap-2">
                          <div className="flex flex-wrap items-center gap-2">
                            <button
                              type="button"
                              onClick={() => handleToggleApproval(rev)}
                              data-action={isApproved ? 'unapprove' : 'approve'}
                              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                                isApproved
                                  ? 'bg-slate-200 hover:bg-slate-300 text-slate-800'
                                  : 'bg-emerald-600 hover:bg-emerald-700 text-white'
                              }`}
                            >
                              <CheckCircle2 className="w-3.5 h-3.5" />
                              <span>{isApproved ? 'Move to Draft' : 'Approve'}</span>
                            </button>

                            <button
                              type="button"
                              onClick={() => handleEditReview(rev)}
                              data-action="edit"
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-300 bg-white hover:border-[#FF641A] hover:text-[#FF641A] text-slate-700 text-xs font-semibold transition-colors cursor-pointer"
                            >
                              <Pencil className="w-3.5 h-3.5" />
                              <span>Edit</span>
                            </button>

                            <button
                              type="button"
                              onClick={() => handleDeleteReview(rev)}
                              data-action="delete"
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
              )}
            </div>

            {/* Publishing Instructions */}
            <div className="rounded-2xl bg-[#081426] text-slate-200 p-5 text-xs space-y-2 border border-slate-800">
              <h3 className="text-sm font-bold text-white">How Approval &amp; Publishing Work</h3>
              <ol className="list-decimal list-inside space-y-1 text-slate-300 leading-relaxed">
                <li>
                  All 10 sample drafts start as <strong>Draft (Pending Approval)</strong> and are
                  never shown to public visitors.
                </li>
                <li>
                  Once an actual customer approves their review, click <strong>Approve</strong> (or{' '}
                  <strong>Edit</strong>), enter their real name and actual 1–5 star rating, and save
                  as <strong>Approved</strong>.
                </li>
                <li>
                  Click <strong>Download reviews.json</strong> and replace{' '}
                  <code className="text-amber-300 font-mono">public/reviews.json</code> to publish
                  approved reviews globally.
                </li>
              </ol>
            </div>
          </div>
        </div>
      </Container>

      {/* Live Preview Area with Toggle: Admin Demo (10 Drafts) vs Public Approved-Only */}
      <div className="border-t border-slate-200 pt-8">
        <Container className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Eye className="w-4 h-4 text-[#FF641A]" />
            <span className="text-xs font-bold uppercase tracking-wider text-slate-700">
              Slider Preview
            </span>
          </div>

          <div className="inline-flex rounded-xl bg-slate-200/80 p-1 text-xs font-semibold">
            <button
              type="button"
              onClick={() => setPreviewMode('demo')}
              id="preview-mode-demo-btn"
              className={`px-3.5 py-1.5 rounded-lg transition-colors cursor-pointer ${
                previewMode === 'demo'
                  ? 'bg-[#081426] text-white shadow-sm'
                  : 'text-slate-700 hover:text-slate-900'
              }`}
            >
              Demo Slider Preview (All {dataset.reviews.length} Drafts &amp; Approved)
            </button>
            <button
              type="button"
              onClick={() => setPreviewMode('public')}
              id="preview-mode-public-btn"
              className={`px-3.5 py-1.5 rounded-lg transition-colors cursor-pointer ${
                previewMode === 'public'
                  ? 'bg-emerald-600 text-white shadow-sm'
                  : 'text-slate-700 hover:text-slate-900'
              }`}
            >
              Public Website View (Approved Only: {approvedCount})
            </button>
          </div>
        </Container>

        <CustomerReviewsSection
          datasetOverride={dataset}
          hideManageLink
          includeDrafts={previewMode === 'demo'}
        />
      </div>
    </main>
  );
};
