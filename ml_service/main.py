"""
PunarNova - AI & ML Price Prediction & Computer Vision Service
Uses a trained scikit-learn ensemble (RandomForestRegressor + GradientBoostingRegressor)
with transparent evaluation metrics, model versioning, and prediction history logging.
"""

from datetime import datetime, timezone
import math
from typing import Any, Dict, List, Optional

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
import numpy as np
from pydantic import BaseModel, Field

from pipeline import (
    CATEGORY_DEPRECIATION_RATES,
    CONDITION_MULTIPLIERS,
    DEMAND_MULTIPLIERS,
    MODEL_VERSION,
    _rows_to_matrix,
    get_prediction_history,
    load_or_train_models,
    record_prediction_history,
)

app = FastAPI(
    title="PunarNova AI Pricing & Vision Engine",
    version="2.5.0",
    description="Scikit-learn ensemble service for fair second-hand student marketplace pricing",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

MODEL_BUNDLE = load_or_train_models()


class PricePredictionRequest(BaseModel):
    category: str = Field(..., description="Educational product category")
    original_price: float = Field(..., gt=0, description="Original purchase price in INR")
    age_months: int = Field(0, ge=0, description="Age of product in months")
    condition: str = Field(..., description="Like New, Excellent, Good, Fair, Needs Repair")
    brand: Optional[str] = "Generic"
    has_accessories: bool = True
    has_packaging: bool = False
    damage_score: Optional[float] = Field(0.0, ge=0.0, le=1.0)
    demand_level: Optional[str] = "medium"


class PricePredictionResponse(BaseModel):
    suggested_price: float
    min_price: float
    max_price: float
    confidence_percentage: float
    condition_diagnosed: str
    pricing_explanation: str
    breakdown_factors: Dict[str, Any]
    model_name: str
    model_version: str
    dataset_origin: str
    metrics: Dict[str, float]


class ImageAnalysisRequest(BaseModel):
    image_names: List[str]
    category_hint: Optional[str] = None
    seller_condition: Optional[str] = None


class ImageAnalysisResponse(BaseModel):
    detected_category: str
    visual_condition: str
    wear_percentage: Optional[float] = None
    edge_defects_detected: bool
    detected_brand: Optional[str]
    confidence: float
    notes: List[str]
    is_assistive_estimate: bool = True


@app.get("/api/ml/health")
def health_check():
    meta = MODEL_BUNDLE["metadata"]
    return {
        "status": "healthy",
        "service": "PunarNova ML Engine",
        "version": meta["model_version"],
        "dataset_origin": meta["dataset_origin"],
        "active_models": [m["name"] for m in meta["models"]],
    }


@app.get("/api/ml/model-stats")
def get_model_stats():
    meta = MODEL_BUNDLE["metadata"]
    return {
        "online": True,
        "model_version": meta["model_version"],
        "dataset_origin": meta["dataset_origin"],
        "trained_at": meta["trained_at"],
        "train_samples": meta["train_samples"],
        "test_samples": meta["test_samples"],
        "ensemble_metrics": meta["ensemble_metrics"],
        "models": meta["models"],
        "ensemble_weights": meta["ensemble_weights"],
        "feature_importance": meta["feature_importance"],
    }


@app.get("/api/ml/prediction-history")
def prediction_history(limit: int = 20):
    return {
        "model_version": MODEL_VERSION,
        "history": get_prediction_history(limit=min(max(limit, 1), 100)),
    }


@app.post("/api/ml/predict-price", response_model=PricePredictionResponse)
def predict_price(payload: PricePredictionRequest):
    orig = float(payload.original_price)
    cond = payload.condition if payload.condition in CONDITION_MULTIPLIERS else "Good"
    age = int(payload.age_months)
    cat = payload.category
    demand = payload.demand_level or "medium"
    damage = float(payload.damage_score or 0.0)

    row = {
        "category": cat,
        "condition": cond,
        "demand_level": demand,
        "original_price": orig,
        "age_months": age,
        "has_accessories": int(payload.has_accessories),
        "has_packaging": int(payload.has_packaging),
        "damage_score": round(damage, 3),
    }
    X = _rows_to_matrix([row])

    rf_pred = float(MODEL_BUNDLE["rf"].predict(X)[0])
    gbr_pred = float(MODEL_BUNDLE["gbr"].predict(X)[0])
    raw_estimate = 0.45 * rf_pred + 0.55 * gbr_pred

    max_cap = orig * 0.90
    min_floor = max(orig * 0.10, 40.0)
    estimated = float(np.clip(raw_estimate, min_floor, max_cap))
    rounded_price = round(estimated / 10.0) * 10.0

    # Derive range & confidence from inter-model agreement + input completeness
    model_disagreement = abs(rf_pred - gbr_pred) / max(estimated, 1.0)
    spread = max(round(max(estimated * 0.12, abs(rf_pred - gbr_pred) * 1.5) / 10.0) * 10.0, 40.0)
    suggested_min = max(rounded_price - spread, min_floor)
    suggested_max = min(rounded_price + spread, max_cap)

    confidence = 92.0 - (model_disagreement * 40.0)
    if age > 24:
        confidence -= 4.0
    if damage > 0.4:
        confidence -= 4.0
    if not payload.has_accessories:
        confidence -= 2.0
    confidence = round(max(min(confidence, 95.0), 65.0), 1)

    base_mult = CONDITION_MULTIPLIERS.get(cond, 0.55)
    deprec_rate = CATEGORY_DEPRECIATION_RATES.get(cat, 0.018)
    age_factor = max(math.exp(-deprec_rate * min(age, 36)), 0.35)
    bonus = 1.0 + (0.05 if payload.has_accessories else 0.0) + (0.05 if payload.has_packaging else 0.0)
    damage_penalty = 1.0 - (damage * 0.35)
    demand_mult = DEMAND_MULTIPLIERS.get(demand, 1.0)

    explanation = (
        f"Scikit-learn ensemble ({MODEL_VERSION}) evaluated {cat} in {cond} condition "
        f"with {age} months of usage, retaining ~{round((rounded_price / orig) * 100)}% of "
        f"the ₹{int(orig)} original price (RF: ₹{round(rf_pred)}, GBR: ₹{round(gbr_pred)})."
    )

    meta = MODEL_BUNDLE["metadata"]
    ens_metrics = meta["ensemble_metrics"]

    record_prediction_history(
        {
            "timestamp": datetime.now(timezone.utc).isoformat(),
            "model_version": meta["model_version"],
            "category": cat,
            "condition": cond,
            "original_price": orig,
            "age_months": age,
            "suggested_price": rounded_price,
            "confidence_percentage": confidence,
        }
    )

    return PricePredictionResponse(
        suggested_price=rounded_price,
        min_price=round(suggested_min),
        max_price=round(suggested_max),
        confidence_percentage=confidence,
        condition_diagnosed=cond,
        pricing_explanation=explanation,
        breakdown_factors={
            "condition_multiplier": round(base_mult, 2),
            "age_depreciation_factor": round(age_factor, 2),
            "accessories_bonus": round(bonus, 2),
            "demand_multiplier": round(demand_mult, 2),
            "damage_deduction": round(damage_penalty, 2),
            "value_retention_percent": round((rounded_price / orig) * 100, 1),
            "rf_estimate": round(rf_pred),
            "gbr_estimate": round(gbr_pred),
        },
        model_name="RandomForest + GradientBoosting Ensemble (scikit-learn)",
        model_version=meta["model_version"],
        dataset_origin=meta["dataset_origin"],
        metrics={
            "mae": ens_metrics["mae"],
            "rmse": ens_metrics["rmse"],
            "r2": ens_metrics["r2_score"],
        },
    )


@app.post("/api/ml/analyze-images", response_model=ImageAnalysisResponse)
def analyze_images(payload: ImageAnalysisRequest):
    """
    Assistive metadata/hint check for uploaded photographs.
    Never fabricates computer-vision surface wear percentages without a vision model.
    """
    cat = payload.category_hint or "Educational Material"
    condition = payload.seller_condition or "Good"

    notes = [
        f"Received {len(payload.image_names)} uploaded image(s) for listing review.",
        "Image-based condition is an assistive estimate; please confirm wear and included accessories manually.",
        "Ensure ISBN/edition or calculator model number is clearly visible in photos.",
    ]

    return ImageAnalysisResponse(
        detected_category=cat,
        visual_condition=condition,
        wear_percentage=None,
        edge_defects_detected=condition in ("Fair", "Needs Repair"),
        detected_brand=None,
        confidence=70.0,
        notes=notes,
        is_assistive_estimate=True,
    )


if __name__ == "__main__":
    import uvicorn

    uvicorn.run("main:app", host="0.0.0.0", port=8000, reload=True)
