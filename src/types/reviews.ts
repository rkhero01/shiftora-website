export type ReviewSource = 'Google' | 'Direct' | 'WhatsApp';

export interface CustomerReview {
  id: string;
  customerName: string;
  rating: 1 | 2 | 3 | 4 | 5;
  reviewText: string;
  location?: string;
  reviewDate?: string;
  source?: ReviewSource;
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
