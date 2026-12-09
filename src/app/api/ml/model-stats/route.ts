import { NextResponse } from 'next/server';

const ML_BASE = (process.env.NEXT_PUBLIC_ML_SERVICE_URL || 'http://127.0.0.1:8000').replace(/\/+$/, '');

export async function GET() {
  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 2000);
    const res = await fetch(`${ML_BASE}/api/ml/model-stats`, {
      cache: 'no-store',
      signal: controller.signal,
    });
    clearTimeout(timeout);

    if (res.ok) {
      const data = await res.json();
      return NextResponse.json({ ...data, online: true });
    }
  } catch {
    // Offline fallback
  }

  return NextResponse.json({
    online: false,
    model_version: 'pn-pricing-ensemble-v2.5 (offline)',
    dataset_origin: 'synthetic_campus_benchmark_v1',
    message: 'Python FastAPI ML service is currently offline. Heuristic fallback is active.',
  });
}
