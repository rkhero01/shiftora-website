import type {
  CustomerReview,
  ReviewSource,
  ReviewStatus,
  ReviewsDataset,
  VerifiedGoogleRatingSummary,
} from '../types/reviews';
import { getAssetUrl } from '../utils/assetUrl';

export const REVIEWS_DRAFT_STORAGE_KEY = 'shiftora_reviews_draft_v2';

export const EMPTY_REVIEWS_DATASET: ReviewsDataset = {
  googleSummary: {
    verified: false,
    averageRating: null,
    totalReviews: null,
    profileUrl: '',
  },
  reviews: [],
};

const VALID_SOURCES: ReadonlySet<string> = new Set(['Google', 'Direct', 'WhatsApp']);

function sanitizeNullableRating(value: unknown): 1 | 2 | 3 | 4 | 5 | null {
  if (value === null || value === undefined || value === '') return null;
  const num = Math.round(Number(value));
  if (!Number.isFinite(num)) return null;
  if (num < 1) return 1;
  if (num > 5) return 5;
  return num as 1 | 2 | 3 | 4 | 5;
}

export function isEligibleForPublicDisplay(review: CustomerReview): boolean {
  return (
    review.status === 'approved' &&
    review.customerName.trim().length >= 2 &&
    review.reviewText.trim().length > 0 &&
    review.rating !== null &&
    review.rating >= 1 &&
    review.rating <= 5
  );
}

export function getApprovedPublicReviews(reviews: CustomerReview[]): CustomerReview[] {
  return reviews.filter(isEligibleForPublicDisplay);
}

export function sanitizeGoogleSummary(raw: unknown): VerifiedGoogleRatingSummary {
  if (!raw || typeof raw !== 'object') {
    return { ...EMPTY_REVIEWS_DATASET.googleSummary };
  }
  const obj = raw as Record<string, unknown>;
  const avg = obj.averageRating === null || obj.averageRating === '' ? null : Number(obj.averageRating);
  const count = obj.totalReviews === null || obj.totalReviews === '' ? null : Math.floor(Number(obj.totalReviews));
  const profileUrl = typeof obj.profileUrl === 'string' ? obj.profileUrl.trim() : '';

  const hasValidMetrics =
    avg !== null &&
    Number.isFinite(avg) &&
    avg >= 1 &&
    avg <= 5 &&
    count !== null &&
    Number.isFinite(count) &&
    count > 0;

  return {
    verified: Boolean(obj.verified) && hasValidMetrics,
    averageRating: hasValidMetrics ? Number(avg.toFixed(1)) : null,
    totalReviews: hasValidMetrics ? count : null,
    profileUrl: /^https?:\/\//i.test(profileUrl) ? profileUrl : '',
  };
}

export function sanitizeReview(raw: unknown, fallbackIndex: number): CustomerReview | null {
  if (!raw || typeof raw !== 'object') return null;
  const obj = raw as Record<string, unknown>;
  const reviewText = typeof obj.reviewText === 'string' ? obj.reviewText.trim() : '';
  if (!reviewText) return null;

  const customerName = typeof obj.customerName === 'string' ? obj.customerName.trim() : '';
  const category = typeof obj.category === 'string' ? obj.category.trim() : '';
  const location = typeof obj.location === 'string' ? obj.location.trim() : '';
  const reviewDate = typeof obj.reviewDate === 'string' ? obj.reviewDate.trim() : '';
  const sourceRaw = typeof obj.source === 'string' ? obj.source.trim() : '';
  const source: ReviewSource | undefined = VALID_SOURCES.has(sourceRaw)
    ? (sourceRaw as ReviewSource)
    : undefined;

  const rating = sanitizeNullableRating(obj.rating);
  const requestedStatus: ReviewStatus = obj.status === 'approved' ? 'approved' : 'draft';

  // Safety guard: a review cannot be 'approved' without a real customer name and 1–5 star rating
  const effectiveStatus: ReviewStatus =
    requestedStatus === 'approved' && customerName.length >= 2 && rating !== null
      ? 'approved'
      : 'draft';

  const id =
    typeof obj.id === 'string' && obj.id.trim().length > 0
      ? obj.id.trim()
      : `rev-${fallbackIndex + 1}`;

  return {
    id,
    ...(category ? { category } : {}),
    customerName,
    rating,
    reviewText,
    ...(location ? { location } : {}),
    ...(reviewDate ? { reviewDate } : {}),
    ...(source ? { source } : {}),
    status: effectiveStatus,
    ...(obj.isSampleDraft && effectiveStatus === 'draft' ? { isSampleDraft: true } : {}),
  };
}

export function sanitizeReviewsDataset(raw: unknown): ReviewsDataset {
  if (!raw || typeof raw !== 'object') {
    return {
      googleSummary: { ...EMPTY_REVIEWS_DATASET.googleSummary },
      reviews: [],
    };
  }
  const obj = raw as Record<string, unknown>;
  const rawReviews = Array.isArray(obj.reviews) ? obj.reviews : [];
  const reviews = rawReviews
    .map((item, idx) => sanitizeReview(item, idx))
    .filter((item): item is CustomerReview => item !== null);

  return {
    googleSummary: sanitizeGoogleSummary(obj.googleSummary),
    reviews,
  };
}

export function loadLocalDraftReviews(): ReviewsDataset | null {
  if (typeof window === 'undefined' || !window.localStorage) return null;
  try {
    const raw = window.localStorage.getItem(REVIEWS_DRAFT_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return sanitizeReviewsDataset(parsed);
  } catch {
    return null;
  }
}

export function saveLocalDraftReviews(dataset: ReviewsDataset): void {
  if (typeof window === 'undefined' || !window.localStorage) return;
  const sanitized = sanitizeReviewsDataset(dataset);
  window.localStorage.setItem(REVIEWS_DRAFT_STORAGE_KEY, JSON.stringify(sanitized, null, 2));
}

export function clearLocalDraftReviews(): void {
  if (typeof window === 'undefined' || !window.localStorage) return;
  window.localStorage.removeItem(REVIEWS_DRAFT_STORAGE_KEY);
}

export async function fetchPublishedReviews(): Promise<ReviewsDataset> {
  try {
    const url = getAssetUrl('/reviews.json');
    const res = await fetch(url, { cache: 'no-store' });
    if (!res.ok) {
      return {
        googleSummary: { ...EMPTY_REVIEWS_DATASET.googleSummary },
        reviews: [],
      };
    }
    const json = await res.json();
    return sanitizeReviewsDataset(json);
  } catch {
    return {
      googleSummary: { ...EMPTY_REVIEWS_DATASET.googleSummary },
      reviews: [],
    };
  }
}

export async function loadActiveReviews(): Promise<{
  dataset: ReviewsDataset;
  isLocalDraft: boolean;
}> {
  const localDraft = loadLocalDraftReviews();
  if (localDraft) {
    return { dataset: localDraft, isLocalDraft: true };
  }
  const published = await fetchPublishedReviews();
  return { dataset: published, isLocalDraft: false };
}
