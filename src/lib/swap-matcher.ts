import { Product, ProductCondition } from '@/types';

export interface SwapCompatibilityBreakdown {
  wantedMatchScore: number; // max 40
  valueParityScore: number; // max 25
  categoryScore: number;    // max 15
  conditionScore: number;   // max 10
  campusBonus: number;      // max 10
}

export interface SwapMatchResult {
  itemA: Product;
  itemB: Product;
  matchScore: number;
  isMutualMatch: boolean;
  breakdown: SwapCompatibilityBreakdown;
  reason: string;
}

const CONDITION_RANK: Record<ProductCondition, number> = {
  'Like New': 5,
  Excellent: 4,
  Good: 3,
  Fair: 2,
  'Needs Repair': 1,
};

function matchesWantedNotes(wantedNotes: string | undefined, candidate: Product): boolean {
  if (!wantedNotes || !wantedNotes.trim()) return false;
  const normalizedNotes = wantedNotes.toLowerCase();
  const tokens = [
    ...candidate.title.toLowerCase().split(/\s+/),
    ...(candidate.subject ? candidate.subject.toLowerCase().split(/\s+/) : []),
    ...candidate.categoryName.toLowerCase().split(/\s+/),
  ].filter((t) => t.length >= 4);

  return tokens.some((token) => normalizedNotes.includes(token));
}

export function computeSwapCompatibility(itemA: Product, itemB: Product): SwapMatchResult {
  const aWantsB = matchesWantedNotes(itemA.exchangeWantedNotes, itemB);
  const bWantsA = matchesWantedNotes(itemB.exchangeWantedNotes, itemA);
  const isMutualMatch = aWantsB && bWantsA;

  // 1. Wanted-item alignment (0-40)
  const wantedMatchScore = isMutualMatch ? 40 : aWantsB || bWantsA ? 26 : 6;

  // 2. Fair value parity (0-25)
  const priceA = Math.max(itemA.sellingPrice || 0, 1);
  const priceB = Math.max(itemB.sellingPrice || 0, 1);
  const ratio = Math.min(priceA, priceB) / Math.max(priceA, priceB);
  const valueParityScore =
    ratio >= 0.85 ? 25 : ratio >= 0.65 ? 18 : ratio >= 0.45 ? 11 : 4;

  // 3. Category compatibility (0-15)
  const categoryScore =
    itemA.categoryId === itemB.categoryId
      ? 15
      : itemA.categoryName.includes('Books') && itemB.categoryName.includes('Books')
      ? 12
      : 6;

  // 4. Condition compatibility (0-10)
  const rankDiff = Math.abs(
    (CONDITION_RANK[itemA.condition] || 3) - (CONDITION_RANK[itemB.condition] || 3)
  );
  const conditionScore = rankDiff === 0 ? 10 : rankDiff === 1 ? 8 : 5;

  // 5. Same-campus handover bonus (0-10)
  const sameCampus = Boolean(itemA.institutionId && itemA.institutionId === itemB.institutionId);
  const campusBonus = sameCampus ? 10 : 3;

  const matchScore = Math.min(
    wantedMatchScore + valueParityScore + categoryScore + conditionScore + campusBonus,
    99
  );

  const reason = isMutualMatch
    ? 'Mutual wanted-item match with strong academic & value alignment.'
    : aWantsB || bWantsA
    ? `One-way wanted match (${Math.round(ratio * 100)}% price parity)${sameCampus ? ' on the same campus' : ''}.`
    : sameCampus
    ? `Same campus (${itemA.institutionName.split(' ')[0]}) with ${Math.round(ratio * 100)}% value parity.`
    : `Cross-campus academic match (${Math.round(ratio * 100)}% value parity).`;

  return {
    itemA,
    itemB,
    matchScore,
    isMutualMatch,
    breakdown: {
      wantedMatchScore,
      valueParityScore,
      categoryScore,
      conditionScore,
      campusBonus,
    },
    reason,
  };
}

export function findTopSwapMatches(products: Product[], limit = 4): SwapMatchResult[] {
  const pairs: SwapMatchResult[] = [];
  for (let i = 0; i < products.length; i++) {
    for (let j = i + 1; j < products.length; j++) {
      const a = products[i];
      const b = products[j];
      if (a.sellerId === b.sellerId) continue;
      const result = computeSwapCompatibility(a, b);
      if (result.matchScore >= 55) {
        pairs.push(result);
      }
    }
  }
  return pairs.sort((a, b) => b.matchScore - a.matchScore).slice(0, limit);
}
