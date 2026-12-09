import { NextResponse } from 'next/server';

const ML_BASE = (process.env.NEXT_PUBLIC_ML_SERVICE_URL || 'http://127.0.0.1:8000').replace(/\/+$/, '');

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const {
      original_price,
      condition,
      age_months,
      category,
      brand,
      has_accessories,
      has_packaging,
      damage_score,
      demand_level,
    } = body;

    const orig = Number(original_price);
    if (!Number.isFinite(orig) || orig <= 0) {
      return NextResponse.json(
        { error: 'original_price must be a positive number' },
        { status: 400 }
      );
    }

    // 1. Try live Python FastAPI scikit-learn ML service first
    try {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 2500);
      const mlRes = await fetch(`${ML_BASE}/api/ml/predict-price`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          category: category || 'Other Educational Products',
          original_price: orig,
          age_months: Number(age_months) || 0,
          condition: condition || 'Good',
          brand: brand || 'Generic',
          has_accessories: has_accessories ?? true,
          has_packaging: has_packaging ?? false,
          damage_score: Number(damage_score) || 0,
          demand_level: demand_level || 'medium',
        }),
        signal: controller.signal,
      });
      clearTimeout(timeout);

      if (mlRes.ok) {
        const mlData = await mlRes.json();
        return NextResponse.json({
          ...mlData,
          provenance: 'ml_service',
          is_estimated: false,
        });
      }
    } catch {
      // Fall through to honest heuristic fallback
    }

    // 2. Honest deterministic heuristic fallback when Python ML service is offline
    const condMult: Record<string, number> = {
      'Like New': 0.82,
      Excellent: 0.72,
      Good: 0.58,
      Fair: 0.42,
      'Needs Repair': 0.22,
    };
    const mult = condMult[condition] || 0.55;
    const ageMonths = Math.max(0, Number(age_months) || 12);
    const ageFactor = Math.max(Math.exp(-0.015 * Math.min(ageMonths, 36)), 0.35);

    const estimated = Math.max(Math.round((orig * mult * ageFactor) / 10) * 10, 40);
    const spread = Math.max(Math.round((estimated * 0.14) / 10) * 10, 40);

    return NextResponse.json({
      suggested_price: estimated,
      min_price: Math.max(estimated - spread, Math.round(orig * 0.12)),
      max_price: Math.min(estimated + spread, Math.round(orig * 0.9)),
      confidence_percentage: 68,
      condition_diagnosed: condition || 'Good',
      pricing_explanation: `Heuristic estimate (FastAPI ML service offline): retains ~${Math.round(
        (estimated / orig) * 100
      )}% of ₹${Math.round(orig)} retail value for ${condition || 'Good'} condition at ${ageMonths} months.`,
      model_name: 'Next.js Heuristic Fallback (ML Service Offline)',
      model_version: 'heuristic-fallback-v1',
      provenance: 'heuristic_fallback',
      is_estimated: true,
      metrics: null,
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Invalid prediction request';
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
