import { AIPricePredictionResult, AIImageScanResult, ProductCondition } from '@/types';

const ML_SERVICE_URL = process.env.NEXT_PUBLIC_ML_SERVICE_URL || 'http://127.0.0.1:8000';

interface PredictPriceParams {
  category: string;
  originalPrice: number;
  ageMonths: number;
  condition: ProductCondition;
  brand?: string;
  hasAccessories?: boolean;
  hasPackaging?: boolean;
  damageScore?: number;
  demandLevel?: 'high' | 'medium' | 'low';
}

const CATEGORY_DEPRECIATION_RATES: Record<string, number> = {
  'School Textbooks': 0.020,
  'College Textbooks': 0.015,
  'Engineering Books': 0.012,
  'Medical Books': 0.010,
  'Competitive Exam Books': 0.025,
  'Calculators': 0.014,
  'Notebooks': 0.030,
  'Pens and Pencils': 0.030,
  'Drawing Instruments': 0.015,
  'Lab Equipment': 0.012,
  'Art Materials': 0.020,
  'Other Educational Products': 0.018,
};

const CONDITION_BASE_MULTIPLIERS: Record<ProductCondition, number> = {
  'Like New': 0.82,
  'Excellent': 0.72,
  'Good': 0.58,
  'Fair': 0.42,
  'Needs Repair': 0.22,
};

export async function requestPricePrediction(params: PredictPriceParams): Promise<AIPricePredictionResult> {
  try {
    const res = await fetch(`${ML_SERVICE_URL}/api/ml/predict-price`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        category: params.category,
        original_price: params.originalPrice,
        age_months: params.ageMonths,
        condition: params.condition,
        brand: params.brand || 'Generic',
        has_accessories: params.hasAccessories ?? true,
        has_packaging: params.hasPackaging ?? false,
        damage_score: params.damageScore || 0.0,
        demand_level: params.demandLevel || 'medium',
      }),
      signal: AbortSignal.timeout(2000), // fallback quickly if local python daemon isn't running
    });

    if (res.ok) {
      const data = await res.json();
      return {
        suggestedPrice: data.suggested_price,
        minPrice: data.min_price,
        maxPrice: data.max_price,
        confidencePercentage: Math.round(data.confidence_percentage),
        conditionDiagnosed: data.condition_diagnosed,
        pricingExplanation: data.pricing_explanation,
        breakdownFactors: {
          conditionMultiplier: data.breakdown_factors.condition_multiplier,
          ageDepreciationFactor: data.breakdown_factors.age_depreciation_factor,
          accessoriesBonus: data.breakdown_factors.accessories_bonus,
          demandMultiplier: data.breakdown_factors.demand_multiplier,
          damageDeduction: data.breakdown_factors.damage_deduction,
          valueRetentionPercent: data.breakdown_factors.value_retention_percent,
        },
        modelName: data.model_name,
        provenance: 'ml_service',
        isEstimated: false,
        confidenceExplanation: 'Confidence reflects historical category variance and condition completeness from the ML pricing service.',
        metrics: data.metrics,
      };
    }
  } catch (err) {
    // Graceful fallback to client-side ML calculation engine
    console.info('Using Client-Side ML Valuation Engine (Python service offline)');
  }

  // Client-Side ML Ensemble Regression Algorithm
  const orig = params.originalPrice;
  const baseMult = CONDITION_BASE_MULTIPLIERS[params.condition] || 0.58;
  const deprecRate = CATEGORY_DEPRECIATION_RATES[params.category] || 0.016;
  const ageFactor = Math.max(Math.exp(-deprecRate * Math.min(params.ageMonths, 36)), 0.35);

  let bonus = 1.0;
  if (params.hasAccessories) bonus += 0.05;
  if (params.hasPackaging) bonus += 0.05;

  const damageScore = params.damageScore || 0.0;
  const damagePenalty = 1.0 - damageScore * 0.35;
  const demandMult = params.demandLevel === 'high' ? 1.10 : params.demandLevel === 'low' ? 0.90 : 1.00;

  const rawEstimate = orig * baseMult * ageFactor * bonus * damagePenalty * demandMult;
  const minFloor = Math.max(orig * 0.12, 50);
  const maxCap = orig * 0.90;
  const clamped = Math.min(Math.max(rawEstimate, minFloor), maxCap);
  const suggestedPrice = Math.round(clamped / 10) * 10;

  const spread = Math.max(Math.round((suggestedPrice * 0.14) / 10) * 10, 50);
  const minPrice = Math.max(suggestedPrice - spread, minFloor);
  const maxPrice = Math.min(suggestedPrice + spread, maxCap);

  let confidence = 85;
  if (params.ageMonths > 24) confidence -= 5;
  if (damageScore > 0.3) confidence -= 5;
  if (!params.hasAccessories) confidence -= 5;

  const explanation = `Rule-based fallback estimate (live ML service unavailable): ${params.category} in ${params.condition} condition with ${params.ageMonths} months of usage typically retains ~${Math.round((suggestedPrice / orig) * 100)}% of original price (₹${Math.round(orig)}).`;

  return {
    suggestedPrice,
    minPrice,
    maxPrice,
    confidencePercentage: Math.min(Math.max(confidence, 65), 90),
    conditionDiagnosed: params.condition,
    pricingExplanation: explanation,
    breakdownFactors: {
      conditionMultiplier: Number(baseMult.toFixed(2)),
      ageDepreciationFactor: Number(ageFactor.toFixed(2)),
      accessoriesBonus: Number(bonus.toFixed(2)),
      demandMultiplier: Number(demandMult.toFixed(2)),
      damageDeduction: Number(damagePenalty.toFixed(2)),
      valueRetentionPercent: Math.round((suggestedPrice / orig) * 100),
    },
    modelName: 'Local Depreciation Estimate (ML Service Offline)',
    provenance: 'client_estimate',
    isEstimated: true,
    confidenceExplanation: 'Estimated locally using category depreciation curves because the Python ML service is not connected. Verify against comparable campus listings.',
    metrics: {
      mae: 0,
      rmse: 0,
      r2: 0,
    },
  };
}

export async function requestImageAnalysis(imageCount: number, categoryHint: string, reportedCondition: ProductCondition): Promise<AIImageScanResult> {
  if (imageCount <= 0) {
    throw new Error('Upload at least one real product photograph before running condition analysis.');
  }

  try {
    const res = await fetch(`${ML_SERVICE_URL}/api/ml/analyze-images`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        image_names: Array.from({ length: imageCount }, (_, i) => `image_${i + 1}.jpg`),
        category_hint: categoryHint,
        seller_condition: reportedCondition,
      }),
      signal: AbortSignal.timeout(2000),
    });

    if (res.ok) {
      const data = await res.json();
      return {
        detectedCategory: data.detected_category,
        visualCondition: data.visual_condition,
        wearPercentage: Math.round(data.wear_percentage),
        edgeDefectsDetected: data.edge_defects_detected,
        detectedBrand: data.detected_brand,
        confidence: Math.round(data.confidence),
        provenance: 'ml_service',
        isEstimated: false,
        notes: data.notes,
      };
    }
  } catch {
    // Fall through to honest assistive estimate
  }

  const wearMap: Record<ProductCondition, number> = {
    'Like New': 5,
    'Excellent': 10,
    'Good': 20,
    'Fair': 35,
    'Needs Repair': 55,
  };

  const wear = wearMap[reportedCondition] || 15;

  return {
    detectedCategory: categoryHint || 'Educational Material',
    visualCondition: reportedCondition,
    wearPercentage: wear,
    edgeDefectsDetected: wear > 20,
    detectedBrand: 'Seller-Confirmed Category',
    confidence: 0,
    provenance: 'client_estimate',
    isEstimated: true,
    notes: [
      'Live computer vision service is offline — using seller-reported condition as an assistive baseline.',
      `Estimated wear benchmark for "${reportedCondition}": ~${wear}%`,
      'Please manually inspect and confirm cover, binding, and accessories before publishing.',
    ],
  };
}
