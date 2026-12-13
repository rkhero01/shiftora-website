import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ChevronLeft,
  ChevronRight,
  MapPin,
  Pause,
  Play,
  Quote,
  Settings2,
  ShieldCheck,
  Star,
} from 'lucide-react';
import { Container } from '../common/Container';
import type { CustomerReview, ReviewsDataset } from '../../types/reviews';
import { DEFAULT_REVIEWS_DATASET } from '../../config/reviewsData';
import {
  getPublishedPublicReviews,
  loadActiveReviews,
} from '../../services/reviewsStorage';

const AUTO_SLIDE_INTERVAL_MS = 3500;
const TRANSITION_DURATION_MS = 500;

export interface CustomerReviewsSectionProps {
  /** Optional controlled dataset (used by the Reviews Manager live preview and tests) */
  datasetOverride?: ReviewsDataset;
  /** Hide the subtle Manage Reviews link when rendered inside the manager preview */
  hideManageLink?: boolean;
  /** Include hidden draft reviews when previewing inside the Admin panel */
  includeDrafts?: boolean;
}

export const StarRating: React.FC<{
  rating: number;
  size?: 'sm' | 'md';
  darkSurface?: boolean;
}> = ({ rating, size = 'sm', darkSurface = false }) => {
  const clamped = Math.max(0, Math.min(5, rating));
  const filledCount = Math.round(clamped);
  const sizeClass = size === 'md' ? 'w-5 h-5' : 'w-4 h-4';

  return (
    <div
      className="inline-flex items-center gap-0.5"
      role="img"
      aria-label={`${clamped.toFixed(clamped % 1 === 0 ? 0 : 1)} out of 5 stars`}
    >
      {[1, 2, 3, 4, 5].map((starIndex) => {
        const isFilled = starIndex <= filledCount;
        return (
          <Star
            key={starIndex}
            className={`${sizeClass} ${
              isFilled
                ? 'fill-[#FF641A] text-[#FF641A]'
                : darkSurface
                ? 'text-slate-600'
                : 'text-slate-300'
            }`}
            aria-hidden="true"
          />
        );
      })}
    </div>
  );
};

function getVisibleCardsForWidth(width: number): number {
  if (width >= 1024) return 3;
  if (width >= 768) return 2;
  return 1;
}

export const CustomerReviewsSection: React.FC<CustomerReviewsSectionProps> = ({
  datasetOverride,
  hideManageLink = false,
  includeDrafts = false,
}) => {
  const [loadedDataset, setLoadedDataset] = useState<ReviewsDataset>(
    datasetOverride ?? DEFAULT_REVIEWS_DATASET
  );
  const [isLocalDraft, setIsLocalDraft] = useState(false);

  const dataset = datasetOverride ?? loadedDataset;
  const publishedReviews = useMemo(
    () => getPublishedPublicReviews(dataset.reviews),
    [dataset.reviews]
  );

  const reviews = includeDrafts ? dataset.reviews : publishedReviews;

  const googleSummary = dataset.googleSummary;
  const hasVerifiedGoogleSummary =
    googleSummary.verified &&
    googleSummary.averageRating !== null &&
    googleSummary.totalReviews !== null &&
    googleSummary.totalReviews > 0;

  const [visibleCount, setVisibleCount] = useState<number>(() =>
    typeof window !== 'undefined' ? getVisibleCardsForWidth(window.innerWidth) : 3
  );
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isTransitioning, setIsTransitioning] = useState(true);
  const [isHoverPaused, setIsHoverPaused] = useState(false);
  const [isUserPaused, setIsUserPaused] = useState(false);
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(false);

  const touchStartXRef = useRef<number | null>(null);
  const resetTimeoutRef = useRef<number | null>(null);

  // Sync with public/reviews.json (or owner's local admin preview) when uncontrolled
  useEffect(() => {
    if (datasetOverride) return;
    let mounted = true;
    loadActiveReviews().then((result) => {
      if (!mounted) return;
      setLoadedDataset(result.dataset);
      setIsLocalDraft(result.isLocalDraft);
    });
    return () => {
      mounted = false;
    };
  }, [datasetOverride]);

  // Responsive card count (3 desktop, 2 tablet, 1 mobile)
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const handleResize = () => {
      setVisibleCount(getVisibleCardsForWidth(window.innerWidth));
    };
    handleResize();
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  // Respect prefers-reduced-motion
  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    setPrefersReducedMotion(mq.matches);
    const onChange = (e: MediaQueryListEvent) => setPrefersReducedMotion(e.matches);
    mq.addEventListener?.('change', onChange);
    return () => mq.removeEventListener?.('change', onChange);
  }, []);

  const totalReviews = reviews.length;
  const effectiveVisible = Math.max(1, Math.min(visibleCount, Math.max(1, totalReviews)));
  const canSlide = totalReviews > effectiveVisible;

  // Reset slider index whenever review count or breakpoint changes
  useEffect(() => {
    setIsTransitioning(false);
    setCurrentIndex(0);
  }, [totalReviews, effectiveVisible, includeDrafts]);

  // Clear pending loop reset timers on unmount
  useEffect(() => {
    return () => {
      if (resetTimeoutRef.current !== null) {
        window.clearTimeout(resetTimeoutRef.current);
      }
    };
  }, []);

  // Seamless infinite-loop cloned track
  const trackItems: CustomerReview[] = useMemo(() => {
    if (!canSlide) return reviews;
    return [...reviews, ...reviews.slice(0, effectiveVisible)];
  }, [canSlide, reviews, effectiveVisible]);

  const scheduleSnapToStart = useCallback(() => {
    if (resetTimeoutRef.current !== null) {
      window.clearTimeout(resetTimeoutRef.current);
    }
    resetTimeoutRef.current = window.setTimeout(() => {
      setIsTransitioning(false);
      setCurrentIndex(0);
    }, TRANSITION_DURATION_MS + 20);
  }, []);

  const handleNext = useCallback(() => {
    if (!canSlide) return;
    setIsTransitioning(true);
    setCurrentIndex((prev) => {
      if (prev >= totalReviews) {
        return 1;
      }
      const next = prev + 1;
      if (next === totalReviews) {
        scheduleSnapToStart();
      }
      return next;
    });
  }, [canSlide, totalReviews, scheduleSnapToStart]);

  const handlePrev = useCallback(() => {
    if (!canSlide) return;
    if (resetTimeoutRef.current !== null) {
      window.clearTimeout(resetTimeoutRef.current);
      resetTimeoutRef.current = null;
    }

    if (currentIndex === 0) {
      setIsTransitioning(false);
      setCurrentIndex(totalReviews);
      window.requestAnimationFrame(() => {
        window.requestAnimationFrame(() => {
          setIsTransitioning(true);
          setCurrentIndex(totalReviews - 1);
        });
      });
      return;
    }

    setIsTransitioning(true);
    setCurrentIndex((prev) => Math.max(0, prev - 1));
  }, [canSlide, currentIndex, totalReviews]);

  const handleGoToSlide = useCallback(
    (index: number) => {
      if (!canSlide) return;
      if (resetTimeoutRef.current !== null) {
        window.clearTimeout(resetTimeoutRef.current);
        resetTimeoutRef.current = null;
      }
      setIsTransitioning(true);
      setCurrentIndex(index % totalReviews);
    },
    [canSlide, totalReviews]
  );

  // Automatic sliding every 3.5 seconds
  const autoSlideActive = canSlide && !isHoverPaused && !isUserPaused && !prefersReducedMotion;
  useEffect(() => {
    if (!autoSlideActive) return;
    const intervalId = window.setInterval(() => {
      handleNext();
    }, AUTO_SLIDE_INTERVAL_MS);
    return () => window.clearInterval(intervalId);
  }, [autoSlideActive, handleNext]);

  const activeDotIndex = totalReviews > 0 ? currentIndex % totalReviews : 0;
  const translatePercent = (currentIndex * 100) / effectiveVisible;

  const handleTouchStart = (e: React.TouchEvent) => {
    touchStartXRef.current = e.touches[0]?.clientX ?? null;
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    if (touchStartXRef.current === null || !canSlide) return;
    const endX = e.changedTouches[0]?.clientX ?? touchStartXRef.current;
    const delta = touchStartXRef.current - endX;
    touchStartXRef.current = null;
    if (Math.abs(delta) < 40) return;
    if (delta > 0) {
      handleNext();
    } else {
      handlePrev();
    }
  };

  return (
    <section
      id="customer-reviews"
      aria-labelledby="customer-reviews-heading"
      className="py-20 bg-[#081426] text-white relative overflow-hidden border-y border-white/10"
    >
      {/* Subtle brand ambient accents */}
      <div className="absolute top-0 left-1/4 w-80 h-80 bg-[#FF641A]/8 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute bottom-0 right-1/4 w-96 h-96 bg-blue-500/8 rounded-full blur-3xl pointer-events-none" />

      <Container className="relative z-10">
        {/* Section Header */}
        <div className="flex flex-col lg:flex-row lg:items-end lg:justify-between gap-6 mb-12">
          <div className="max-w-2xl">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#FF641A]/15 border border-[#FF641A]/30 px-3 py-1 text-xs font-semibold uppercase tracking-wider text-[#FF641A] mb-3">
              <Quote className="w-3.5 h-3.5 text-[#FF641A]" />
              Customer Reviews
            </span>
            <h2
              id="customer-reviews-heading"
              className="text-3xl sm:text-4xl font-extrabold tracking-tight text-white"
            >
              What Our Customers Say
            </h2>
            <p className="mt-3 text-sm sm:text-base text-slate-300 leading-relaxed">
              Relocation feedback highlights across household shifting, furniture packing, and
              office moves in Delhi, Gurgaon, Faridabad, and Noida.
            </p>
          </div>

          {/* Optional Verified Google Rating Badge (hidden unless verified) + Slider Navigation */}
          <div className="flex flex-wrap items-center gap-3">
            {hasVerifiedGoogleSummary && (
              <div
                id="verified-google-rating-badge"
                className="inline-flex items-center gap-3.5 rounded-2xl bg-white/10 border border-white/15 px-4 py-3 backdrop-blur-sm"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-2xl font-black text-white leading-none">
                      {googleSummary.averageRating?.toFixed(1)}
                    </span>
                    <StarRating rating={googleSummary.averageRating ?? 5} size="sm" darkSurface />
                  </div>
                  <div className="mt-1 text-xs text-slate-300 flex items-center gap-1.5">
                    <ShieldCheck className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                    <span>
                      Verified Google Rating &bull; {googleSummary.totalReviews} Reviews
                    </span>
                  </div>
                </div>
                {googleSummary.profileUrl && (
                  <a
                    href={googleSummary.profileUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-xs font-semibold text-[#FF641A] hover:text-orange-300 underline underline-offset-2 shrink-0"
                  >
                    View on Google
                  </a>
                )}
              </div>
            )}

            {/* Slider Controls */}
            {canSlide && (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setIsUserPaused((prev) => !prev)}
                  aria-label={isUserPaused ? 'Resume automatic review slider' : 'Pause automatic review slider'}
                  title={isUserPaused ? 'Resume auto-slide' : 'Pause auto-slide'}
                  id="reviews-autoplay-toggle"
                  className="w-10 h-10 rounded-xl bg-white/10 hover:bg-white/20 border border-white/15 text-white flex items-center justify-center transition-colors cursor-pointer"
                >
                  {isUserPaused ? <Play className="w-4 h-4" /> : <Pause className="w-4 h-4" />}
                </button>
                <button
                  type="button"
                  onClick={handlePrev}
                  aria-label="Previous customer review"
                  id="reviews-prev-btn"
                  className="w-10 h-10 rounded-xl bg-white/10 hover:bg-[#FF641A] border border-white/15 hover:border-[#FF641A] text-white flex items-center justify-center transition-colors cursor-pointer"
                >
                  <ChevronLeft className="w-5 h-5" />
                </button>
                <button
                  type="button"
                  onClick={handleNext}
                  aria-label="Next customer review"
                  id="reviews-next-btn"
                  className="w-10 h-10 rounded-xl bg-white/10 hover:bg-[#FF641A] border border-white/15 hover:border-[#FF641A] text-white flex items-center justify-center transition-colors cursor-pointer"
                >
                  <ChevronRight className="w-5 h-5" />
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Local Admin Edit Preview Notice (only visible if owner edited locally in this browser) */}
        {isLocalDraft && !hideManageLink && (
          <div className="mb-6 rounded-xl bg-amber-500/15 border border-amber-400/35 px-4 py-2.5 text-xs text-amber-200 flex flex-wrap items-center justify-between gap-2">
            <span>
              Previewing local review edits saved in this browser. Download <code className="font-mono">reviews.json</code> from the Reviews Manager to publish globally.
            </span>
            <Link
              to="/admin/reviews"
              className="font-semibold text-amber-300 hover:text-white underline"
            >
              Open Reviews Manager
            </Link>
          </div>
        )}

        {/* Slider Track */}
        {totalReviews > 0 ? (
          <div
            className="relative"
            onMouseEnter={() => setIsHoverPaused(true)}
            onMouseLeave={() => setIsHoverPaused(false)}
            onFocusCapture={() => setIsHoverPaused(true)}
            onBlurCapture={() => setIsHoverPaused(false)}
            onTouchStart={handleTouchStart}
            onTouchEnd={handleTouchEnd}
            role="region"
            aria-roledescription="carousel"
            aria-label="Customer reviews slider"
          >
            {/* Overflow Viewport */}
            <div className="overflow-hidden -mx-3 py-1">
              <div
                id="reviews-slider-track"
                className={`flex ${
                  isTransitioning ? 'transition-transform duration-500 ease-out' : 'transition-none'
                }`}
                style={{
                  transform: `translateX(-${translatePercent}%)`,
                }}
              >
                {trackItems.map((review, idx) => {
                  const hasCustomerName = review.customerName.trim().length > 0;
                  const hasRating = review.rating !== null;

                  return (
                    <div
                      key={`${review.id}-${idx}`}
                      className="shrink-0 px-3"
                      style={{ width: `${100 / effectiveVisible}%` }}
                    >
                      <article className="h-full rounded-2xl bg-white text-slate-900 border border-slate-200/90 shadow-xl p-6 flex flex-col justify-between relative overflow-hidden">
                        {/* Subtle top orange brand accent bar */}
                        <div className="absolute top-0 inset-x-0 h-1 bg-gradient-to-r from-[#081426] via-[#FF641A] to-[#FF641A]" />

                        <div>
                          {/* Card Top: Review Title + Quote Icon */}
                          <div className="flex items-start justify-between gap-3 mb-4 pt-1">
                            <div>
                              <h3 className="text-base font-extrabold text-[#081426] tracking-tight">
                                {review.category}
                              </h3>
                              {hasRating && review.rating !== null && (
                                <div className="mt-1.5 flex items-center gap-2">
                                  <StarRating rating={review.rating} size="sm" />
                                  <span className="text-xs font-bold text-slate-700">
                                    {review.rating.toFixed(1)}
                                  </span>
                                </div>
                              )}
                            </div>
                            <Quote
                              className="w-7 h-7 text-[#FF641A]/25 shrink-0"
                              aria-hidden="true"
                            />
                          </div>

                          {/* Exact Review Text */}
                          <p className="text-sm text-slate-700 leading-relaxed">
                            &ldquo;{review.reviewText}&rdquo;
                          </p>
                        </div>

                        {/* Card Footer (No fake customer names, no fake profile photos, no fake Google badges) */}
                        <div className="mt-6 pt-4 border-t border-slate-100 flex items-center justify-between gap-3">
                          <div className="min-w-0">
                            {hasCustomerName ? (
                              <p className="text-sm font-bold text-slate-900 truncate">
                                {review.customerName}
                              </p>
                            ) : (
                              <p className="text-xs font-semibold text-slate-500">
                                Shiftora Logistics
                              </p>
                            )}
                            {review.location && (
                              <p className="text-xs text-slate-500 flex items-center gap-1 mt-0.5 truncate">
                                <MapPin className="w-3 h-3 text-[#FF641A] shrink-0" />
                                <span className="truncate">{review.location}</span>
                              </p>
                            )}
                          </div>

                          <div className="text-right shrink-0">
                            {review.status === 'draft' ? (
                              <span className="inline-block text-[10px] font-semibold uppercase tracking-wider px-2 py-0.5 rounded-full bg-amber-100 text-amber-800">
                                Hidden Draft
                              </span>
                            ) : review.source ? (
                              <span className="inline-block text-[10px] font-semibold uppercase tracking-wider px-2 py-0.5 rounded-full bg-slate-100 text-slate-600">
                                {review.source}
                              </span>
                            ) : null}
                            {review.reviewDate && (
                              <span className="block text-[11px] text-slate-400 mt-0.5">
                                {review.reviewDate}
                              </span>
                            )}
                          </div>
                        </div>
                      </article>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Pagination Dots & Slide Counter */}
            {canSlide && (
              <div className="mt-8 flex flex-col sm:flex-row items-center justify-between gap-4">
                <div
                  className="flex items-center gap-2 flex-wrap justify-center"
                  role="tablist"
                  aria-label="Choose a review slide"
                >
                  {reviews.map((rev, idx) => {
                    const isActive = idx === activeDotIndex;
                    return (
                      <button
                        key={rev.id}
                        type="button"
                        role="tab"
                        aria-selected={isActive}
                        aria-label={`Show review ${idx + 1}: ${rev.category}`}
                        onClick={() => handleGoToSlide(idx)}
                        className={`h-2.5 rounded-full transition-all duration-300 cursor-pointer ${
                          isActive
                            ? 'w-8 bg-[#FF641A]'
                            : 'w-2.5 bg-white/25 hover:bg-white/50'
                        }`}
                      />
                    );
                  })}
                </div>

                <div className="flex items-center gap-4 text-xs text-slate-400">
                  <span>
                    Review {activeDotIndex + 1} of {totalReviews}
                  </span>
                  {!hideManageLink && (
                    <Link
                      to="/admin/reviews"
                      id="manage-reviews-link"
                      className="inline-flex items-center gap-1 text-slate-300 hover:text-[#FF641A] transition-colors font-medium"
                    >
                      <Settings2 className="w-3.5 h-3.5" />
                      <span>Edit Reviews</span>
                    </Link>
                  )}
                </div>
              </div>
            )}
          </div>
        ) : (
          <div
            id="reviews-ready-state"
            className="rounded-3xl bg-white/5 border border-white/12 p-8 text-center max-w-2xl mx-auto"
          >
            <p className="text-sm text-slate-300">
              No published reviews yet. Add or publish reviews from the Reviews Manager.
            </p>
            {!hideManageLink && (
              <Link
                to="/admin/reviews"
                className="mt-4 inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#FF641A] text-white text-xs font-semibold"
              >
                <Settings2 className="w-4 h-4" />
                <span>Open Reviews Manager</span>
              </Link>
            )}
          </div>
        )}
      </Container>
    </section>
  );
};
