export type ReviewSource = 'Google' | 'Direct' | 'WhatsApp';

export type ReviewStatus = 'published' | 'draft';

export interface CustomerReview {
  id: string;
  /** Review card title / service label (editable) */
  category: string;
  /** Actual customer name (leave blank until real customer name is added) */
  customerName: string;
  /** Actual customer star rating 1–5 (leave null until real rating is added) */
  rating: 1 | 2 | 3 | 4 | 5 | null;
  /** Review text (editable) */
  reviewText: string;
  /** Optional customer city/location */
  location?: string;
  reviewDate?: string;
  source?: ReviewSource;
  /** 'published' reviews show in the homepage slider; 'draft' reviews stay hidden */
  status: ReviewStatus;
  /** Indicates temporary demo content pending real customer name/rating updates */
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
