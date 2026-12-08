import { DealScoreResult, DealGrade, Product } from '@/types';

/**
 * Centralized percentage reduction helper.
 * Returns null when referencePrice is missing, <= 0, or <= sellingPrice.
 */
export function calculateDiscountPercent(
  sellingPrice: number,
  referencePrice?: number | null
): number | null {
  if (!referencePrice || !Number.isFinite(referencePrice) || referencePrice <= 0) {
    return null;
  }
  if (!Number.isFinite(sellingPrice) || sellingPrice < 0 || sellingPrice >= referencePrice) {
    return 0;
  }
  return Math.round(((referencePrice - sellingPrice) / referencePrice) * 100);
}

/**
 * Calculate retail savings percentage (Selling Price vs Original Retail MSRP).
 */
export function calculateRetailDiscountPercent(
  sellingPrice: number,
  originalPrice?: number | null
): number {
  return calculateDiscountPercent(sellingPrice, originalPrice) ?? 0;
}

/**
 * Calculate campus-median comparison percentage (Selling Price vs Campus Category Median).
 */
export function calculateMedianDiscountPercent(
  sellingPrice: number,
  categoryMedianPrice?: number | null
): number {
  return calculateDiscountPercent(sellingPrice, categoryMedianPrice) ?? 0;
}

/**
 * Calculate dynamic Deal Score for an educational item.
 * Separates retail MSRP savings from campus-median comparisons.
 */
export function calculateDealScore(
  sellingPrice: number,
  originalPrice: number,
  categoryName: string,
  condition: string,
  existingProducts: Product[] = []
): DealScoreResult {
  const orig = Number.isFinite(originalPrice) && originalPrice > 0 ? originalPrice : 0;
  const sell = Number.isFinite(sellingPrice) && sellingPrice > 0 ? sellingPrice : 0;

  // 1. Calculate category median from existing campus/platform listings
  const categoryItems = existingProducts.filter(
    (p) => p.categoryName.toLowerCase() === categoryName.toLowerCase() && p.sellingPrice > 0
  );

  let categoryMedianPrice: number;
  if (categoryItems.length >= 2) {
    const prices = categoryItems.map((p) => p.sellingPrice).sort((a, b) => a - b);
    const mid = Math.floor(prices.length / 2);
    categoryMedianPrice =
      prices.length % 2 !== 0 ? prices[mid] : Math.round((prices[mid - 1] + prices[mid]) / 2);
  } else if (orig > 0) {
    categoryMedianPrice = Math.round(orig * 0.55);
  } else {
    categoryMedianPrice = sell;
  }

  // 2. Expected condition benchmark
  const conditionFairFraction: Record<string, number> = {
    'Like New': 0.65,
    'Excellent': 0.55,
    'Good': 0.45,
    'Fair': 0.35,
    'Needs Repair': 0.20,
  };
  const expectedFraction = conditionFairFraction[condition] || 0.48;
  const benchmarkFairPrice = orig > 0 ? Math.round(orig * expectedFraction) : categoryMedianPrice;

  // 3. Separate exact comparisons
  const discountVsOriginal =
    orig > 0 ? ((orig - sell) / orig) * 100 : 0;
  const discountVsMedian =
    categoryMedianPrice > 0 ? ((categoryMedianPrice - sell) / categoryMedianPrice) * 100 : 0;

  const pctBelowMedian = Math.max(0, Math.round(discountVsMedian));
  const pctBelowRetail = Math.max(0, Math.round(discountVsOriginal));

  // 4. Score calculation out of 100
  let score = 50 + discountVsMedian * 0.6 + discountVsOriginal * 0.2;
  score = Math.max(10, Math.min(Math.round(score), 99));

  // 5. Grade Assignment
  let grade: DealGrade = 'Fair Price';
  let assessmentNote =
    categoryMedianPrice > 0
      ? `Priced near the campus category median of ₹${Math.round(categoryMedianPrice)}.`
      : `Priced around estimated fair value of ₹${benchmarkFairPrice}.`;

  if (discountVsMedian >= 40 || discountVsOriginal >= 55) {
    grade = 'Steal Deal';
    assessmentNote =
      pctBelowMedian > 0
        ? `Priced ${pctBelowMedian}% below campus category median (₹${Math.round(categoryMedianPrice)})${pctBelowRetail > 0 ? ` and ${pctBelowRetail}% off retail` : ''}.`
        : `Priced ${pctBelowRetail}% below retail price.`;
  } else if (discountVsMedian >= 20 || discountVsOriginal >= 40) {
    grade = 'Great Value';
    assessmentNote =
      orig > sell
        ? `Saves ₹${Math.round(orig - sell)} (${pctBelowRetail}%) compared to retail price.`
        : `Priced ${pctBelowMedian}% below the campus category median.`;
  } else if (categoryMedianPrice > 0 && sell > categoryMedianPrice * 1.15) {
    grade = 'Above Average';
    assessmentNote = `Priced above the campus category median (₹${Math.round(categoryMedianPrice)}).`;
  }

  return {
    grade,
    percentageBelowMedian: pctBelowMedian,
    categoryMedianPrice: Math.round(categoryMedianPrice),
    scoreOutOf100: score,
    assessmentNote,
  };
}
