import type { ReviewsDataset } from '../types/reviews';

/**
 * Easily editable default customer reviews dataset for Shiftora Logistics.
 * Currently holds the 10 temporary demo reviews (exact provided wording,
 * no fake customer names, no profile photos, and no Google verification badges).
 * Update customerName, rating (1–5), reviewText, or title here, in public/reviews.json,
 * or via /admin/reviews.
 */
export const DEFAULT_REVIEWS_DATASET: ReviewsDataset = {
  googleSummary: {
    verified: false,
    averageRating: null,
    totalReviews: null,
    profileUrl: '',
  },
  reviews: [
    {
      id: 'review-1',
      category: 'Household Shifting',
      customerName: '',
      rating: null,
      reviewText:
        'Shifting ka experience achha raha. Packing aur सामान ki handling professional tareeke se ki gayi.',
      status: 'published',
      isSampleDraft: true,
    },
    {
      id: 'review-2',
      category: 'Furniture Packing',
      customerName: '',
      rating: null,
      reviewText:
        'Furniture ki packing achhe se ki gayi. Saara samaan carefully wrap kiya gaya.',
      status: 'published',
      isSampleDraft: true,
    },
    {
      id: 'review-3',
      category: 'Delhi to Gurgaon',
      customerName: '',
      rating: null,
      reviewText:
        'Relocation process smooth raha. Team ne shifting ke dauran achha coordination rakha.',
      location: 'Delhi to Gurgaon',
      status: 'published',
      isSampleDraft: true,
    },
    {
      id: 'review-4',
      category: 'Office Relocation',
      customerName: '',
      rating: null,
      reviewText:
        'Office shifting ke liye professional service mili. Packing aur सामान ki arrangement achhi thi.',
      status: 'published',
      isSampleDraft: true,
    },
    {
      id: 'review-5',
      category: 'Safe Packing',
      customerName: '',
      rating: null,
      reviewText:
        'Household items ko properly pack kiya gaya. Overall service experience satisfactory raha.',
      status: 'published',
      isSampleDraft: true,
    },
    {
      id: 'review-6',
      category: 'Door-to-Door Moving',
      customerName: '',
      rating: null,
      reviewText:
        'Pickup se delivery tak communication achha raha. Shifting process convenient tha.',
      status: 'published',
      isSampleDraft: true,
    },
    {
      id: 'review-7',
      category: 'Furniture Relocation',
      customerName: '',
      rating: null,
      reviewText:
        'Furniture aur bade items ko carefully handle kiya gaya. Packing quality achhi thi.',
      status: 'published',
      isSampleDraft: true,
    },
    {
      id: 'review-8',
      category: 'Local Shifting',
      customerName: '',
      rating: null,
      reviewText:
        'Local shifting ke liye service li thi. Team ka behaviour cooperative raha.',
      status: 'published',
      isSampleDraft: true,
    },
    {
      id: 'review-9',
      category: 'Professional Team',
      customerName: '',
      rating: null,
      reviewText:
        'Packing team ka behaviour professional tha. Samaan ko व्यवस्थित तरीके से pack kiya gaya.',
      status: 'published',
      isSampleDraft: true,
    },
    {
      id: 'review-10',
      category: 'Relocation Experience',
      customerName: '',
      rating: null,
      reviewText:
        'Overall relocation experience achha raha. Team ne shifting process mein support kiya.',
      status: 'published',
      isSampleDraft: true,
    },
  ],
};
