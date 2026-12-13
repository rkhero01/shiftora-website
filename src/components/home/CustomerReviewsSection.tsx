import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ChevronLeft,
  ChevronRight,
  Mail,
  MapPin,
  MessageCircle,
  Pause,
  Play,
  Quote,
  Settings2,
  ShieldCheck,
  Star,
} from 'lucide-react';
import { Container } from '../common/Container';
import { siteConfig } from '../../config/siteConfig';
import type { CustomerReview, ReviewsDataset } from '../../types/reviews';
import {
  EMPTY_REVIEWS_DATASET,
  getApprovedPublicReviews,
  loadActiveReviews,
} from '../../services/reviewsStorage';

const AUTO_SLIDE_INTERVAL_MS = 3500;
const TRANSITION_DURATION_MS = 500;

export interface CustomerReviewsSectionProps {
  /** Optional controlled dataset (used by the Reviews Manager live preview and tests) */
  datasetOverride?: ReviewsDataset;
  /** Hide the subtle Manage Reviews link when already rendered inside the manager preview */
  hideManageLink?: boolean;
  /**
   * Admin-only preview flag.
   * Defaults to false so ONLY approved reviews are shown on the public website.
   */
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

function getInitials(label: string): string {
  const parts = label.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'SL';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export const CustomerReviewsSection: React.FC<CustomerReviewsSectionProps> = ({
  datasetOverride,
  hideManageLink = false,
  includeDrafts = false,
}) => {
  const [loadedDataset, setLoadedDataset] = useState<ReviewsDataset>(
    datasetOverride ?? EMPTY_REVIEWS_DATASET
  );
  const [isLocalDraft, setIsLocalDraft] = useState(false);
  const [isLoading, setIsLoading] = useState(!datasetOverride);

  const dataset = datasetOverride ?? loadedDataset;
  const approvedReviews = useMemo(
    () => getApprovedPublicReviews(dataset.reviews),
    [dataset.reviews]
  );

  // Public website strictly renders approved reviews only; drafts appear ONLY in explicit admin demo preview
  const reviews = includeDrafts ? dataset.reviews : approvedReviews;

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

  // Load published reviews (or owner local draft preview) when uncontrolled
  useEffect(() => {
    if (datasetOverride) {
      setIsLoading(false);
      return;
    }
    let mounted = true;
    loadActiveReviews().then((result) => {
      if (!mounted) return;
      setLoadedDataset(result.dataset);
      setIsLocalDraft(result.isLocalDraft);
      setIsLoading(false);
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

  // Build seamless cloned track when sliding is active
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

  const whatsappReviewUrl = `${siteConfig.contact.whatsappUrl}?text=${encodeURIComponent(
    'Hello Shiftora Logistics, I recently relocated with your team and would like to share my customer review.'
  )}`;

  const emailReviewUrl = `mailto:${siteConfig.contact.email}?subject=${encodeURIComponent(
    'Customer Review - Shiftora Logistics'
  )}`;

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
              <Star className="w-3.5 h-3.5 fill-[#FF641A] text-[#FF641A]" />
              Customer Reviews &amp; Ratings
            </span>
            <h2
              id="customer-reviews-heading"
              className="text-3xl sm:text-4xl font-extrabold tracking-tight text-white"
            >
              What Our Customers Say
            </h2>
            <p className="mt-3 text-sm sm:text-base text-slate-300 leading-relaxed">
              Verified feedback from families and businesses who relocated with Shiftora Logistics
              across Delhi, Gurgaon, Faridabad, and Noida.
            </p>
          </div>

          {/* Verified Google Rating Badge (ONLY shown when verified data exists) & Controls */}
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

        {/* Admin Demo Preview Banner (only when includeDrafts is explicitly enabled inside Admin) */}
        {includeDrafts && (
          <div className="mb-6 rounded-xl bg-amber-500/15 border border-amber-400/35 px-4 py-2.5 text-xs text-amber-200 flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-amber-300 shrink-0" />
            <span>
              <strong>Admin Demo Preview:</strong> Showing sample/draft reviews to test the 3.5s automatic slider. Unapproved drafts are strictly hidden from the live public website.
            </span>
          </div>
        )}

        {/* Local Draft Preview Banner (only visible to owner previewing local edits) */}
        {isLocalDraft && !hideManageLink && (
          <div className="mb-6 rounded-xl bg-amber-500/15 border border-amber-400/35 px-4 py-2.5 text-xs text-amber-200 flex flex-wrap items-center justify-between gap-2">
            <span>
              Previewing local review changes saved in this browser. Download <code className="font-mono">reviews.json</code> from the Reviews Manager to publish permanently.
            </span>
            <Link
              to="/admin/reviews"
              className="font-semibold text-amber-300 hover:text-white underline"
            >
              Open Reviews Manager
            </Link>
          </div>
        )}

        {/* Slider Content OR Honest Verified-Only Empty State */}
        {isLoading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[1, 2, 3].map((slot) => (
              <div
                key={slot}
                className="h-56 rounded-2xl bg-white/5 border border-white/10 animate-pulse p-6"
                aria-hidden="true"
              />
            ))}
          </div>
        ) : totalReviews > 0 ? (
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
                  const isDraftCard = review.status !== 'approved';
                  const displayHeading =
                    review.customerName.trim() ||
                    review.category ||
                    'Sample Draft (Pending Customer Name)';
                  return (
                    <div
                      key={`${review.id}-${idx}`}
                      className="shrink-0 px-3"
                      style={{ width: `${100 / effectiveVisible}%` }}
                    >
                      <article
                        className={`h-full rounded-2xl bg-white text-slate-900 border shadow-xl p-6 flex flex-col justify-between ${
                          isDraftCard
                            ? 'border-amber-300/90 ring-1 ring-amber-200'
                            : 'border-slate-200/90'
                        }`}
                      >
                        <div>
                          {/* Card Top: Stars or Pending Badge + Quote Icon */}
                          <div className="flex items-center justify-between gap-2 mb-4">
                            {review.rating !== null ? (
                              <div className="flex items-center gap-2">
                                <StarRating rating={review.rating} size="sm" />
                                <span className="text-xs font-bold text-slate-700">
                                  {review.rating.toFixed(1)}
                                </span>
                              </div>
                            ) : (
                              <span className="inline-flex items-center gap-1 text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-800 border border-amber-200">
                                Sample Draft &bull; Rating Pending
                              </span>
                            )}
                            <Quote
                              className="w-6 h-6 text-[#FF641A]/25 shrink-0"
                              aria-hidden="true"
                            />
                          </div>

                          {/* Optional Category Pill */}
                          {review.category && (
                            <span className="inline-block mb-2.5 text-[11px] font-bold uppercase tracking-wider text-[#FF641A] bg-orange-50 border border-orange-100 px-2.5 py-0.5 rounded-md">
                              {review.category}
                            </span>
                          )}

                          {/* Review Text */}
                          <p className="text-sm text-slate-700 leading-relaxed">
                            &ldquo;{review.reviewText}&rdquo;
                          </p>
                        </div>

                        {/* Reviewer Footer */}
                        <div className="mt-6 pt-4 border-t border-slate-100 flex items-center justify-between gap-3">
                          <div className="flex items-center gap-3 min-w-0">
                            <div className="w-10 h-10 rounded-full bg-[#081426] text-white font-bold text-xs flex items-center justify-center shrink-0 ring-2 ring-[#FF641A]/30">
                              {getInitials(displayHeading)}
                            </div>
                            <div className="min-w-0">
                              <h3 className="text-sm font-bold text-slate-900 truncate">
                                {review.customerName.trim() || 'Pending Customer Approval'}
                              </h3>
                              {review.location && (
                                <p className="text-xs text-slate-500 flex items-center gap-1 mt-0.5 truncate">
                                  <MapPin className="w-3 h-3 text-[#FF641A] shrink-0" />
                                  <span className="truncate">{review.location}</span>
                                </p>
                              )}
                            </div>
                          </div>

                          {(isDraftCard || review.source || review.reviewDate) && (
                            <div className="text-right shrink-0">
                              {isDraftCard ? (
                                <span className="inline-block text-[10px] font-semibold uppercase tracking-wider px-2 py-0.5 rounded-full bg-amber-100 text-amber-800">
                                  Draft Only
                                </span>
                              ) : (
                                review.source && (
                                  <span className="inline-block text-[10px] font-semibold uppercase tracking-wider px-2 py-0.5 rounded-full bg-slate-100 text-slate-600">
                                    {review.source}
                                  </span>
                                )
                              )}
                              {review.reviewDate && (
                                <span className="block text-[11px] text-slate-400 mt-0.5">
                                  {review.reviewDate}
                                </span>
                              )}
                            </div>
                          )}
                        </div>
                      </article>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Pagination Dots & Navigation Info Row */}
            {canSlide && (
              <div className="mt-8 flex flex-col sm:flex-row items-center justify-between gap-4">
                <div
                  className="flex items-center gap-2 flex-wrap justify-center"
                  role="tablist"
                  aria-label="Choose a review slide"
                >
                  {reviews.map((rev, idx) => {
                    const isActive = idx === activeDotIndex;
                    const dotLabel =
                      rev.customerName.trim() || rev.category || `Review ${idx + 1}`;
                    return (
                      <button
                        key={rev.id}
                        type="button"
                        role="tab"
                        aria-selected={isActive}
                        aria-label={`Show review ${idx + 1}: ${dotLabel}`}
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
                      className="inline-flex items-center gap-1 text-slate-300 hover:text-[#FF641A] transition-colors font-medium"
                    >
                      <Settings2 className="w-3.5 h-3.5" />
                      <span>Manage Reviews</span>
                    </Link>
                  )}
                </div>
              </div>
            )}
          </div>
        ) : (
          /* Honest Verified-Only Public Ready State (Zero Unapproved Drafts / Zero Fake Reviews) */
          <div
            id="reviews-ready-state"
            className="rounded-3xl bg-white/5 border border-white/12 p-8 sm:p-10 text-center max-w-3xl mx-auto backdrop-blur-sm"
          >
            <div className="inline-flex items-center justify-center mb-4">
              <StarRating rating={5} size="md" darkSurface />
            </div>
            <h3 className="text-xl sm:text-2xl font-bold text-white">
              Verified Customer Reviews Coming Soon
            </h3>
            <p className="mt-3 text-sm text-slate-300 leading-relaxed max-w-xl mx-auto">
              Shiftora Logistics publishes only customer-approved reviews from real relocations—we
              never display unverified testimonials, fake customer names, or fabricated ratings.
              Moved with us recently? Share your genuine experience below.
            </p>

            <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
              <a
                href={whatsappReviewUrl}
                target="_blank"
                rel="noopener noreferrer"
                id="share-review-whatsapp-btn"
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-sm font-semibold transition-colors shadow-md"
              >
                <MessageCircle className="w-4 h-4" />
                <span>Share Review on WhatsApp</span>
              </a>
              <a
                href={emailReviewUrl}
                id="share-review-email-btn"
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#FF641A] hover:bg-orange-500 text-white text-sm font-semibold transition-colors shadow-md"
              >
                <Mail className="w-4 h-4" />
                <span>Email Your Feedback</span>
              </a>
              {!hideManageLink && (
                <Link
                  to="/admin/reviews"
                  id="manage-reviews-link"
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 border border-white/15 text-white text-sm font-semibold transition-colors"
                >
                  <Settings2 className="w-4 h-4 text-[#FF641A]" />
                  <span>Review Admin &amp; Drafts</span>
                </Link>
              )}
            </div>
          </div>
        )}
      </Container>
    </section>
  );
};
