export type ReviewSource = 'Google' | 'Direct' | 'WhatsApp';

export type ReviewStatus = 'draft' | 'approved';

export interface CustomerReview {
  id: string;
  /** Optional topic/service label (e.g., "Household Shifting", "Delhi to Gurgaon") */
  category?: string;
  /** Real customer name (empty on unapproved sample drafts until verified customer approves) */
  customerName: string;
  /** Actual verified 1–5 star rating (null on unapproved sample drafts until customer provides rating) */
  rating: 1 | 2 | 3 | 4 | 5 | null;
  reviewText: string;
  location?: string;
  reviewDate?: string;
  source?: ReviewSource;
  /** Only 'approved' reviews are displayed on the public website */
  status: ReviewStatus;
  /** Marks initial sample/demo draft content pending actual customer approval */
  isSampleDraft?: boolean;
}

export interface VerifiedGoogleRatingSummary {
  /** Must be true only when real, verified Google Business Profile metrics are entered */
  verified: boolean;
  averageRating: number | null;
  totalReviews: number | null;
  profileUrl: string;
}

export interface ReviewsDataset {
  googleSummary: VerifiedGoogleRatingSummary;
  reviews: CustomerReview[];
}
