"""
PunarNova - Modular Scikit-Learn Price Prediction Pipeline
Trains and evaluates an ensemble of RandomForestRegressor + GradientBoostingRegressor
on a clearly labelled synthetic campus marketplace benchmark dataset.
"""

from __future__ import annotations

import json
import math
import pickle
from datetime import datetime, timezone
from pathlib import Path
from typing import Any, Dict, List, Tuple

import numpy as np
from sklearn.compose import ColumnTransformer
from sklearn.ensemble import GradientBoostingRegressor, RandomForestRegressor
from sklearn.metrics import mean_absolute_error, mean_squared_error, r2_score
from sklearn.model_selection import train_test_split
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import OneHotEncoder

ARTIFACTS_DIR = Path(__file__).resolve().parent / "artifacts"
MODEL_PATH = ARTIFACTS_DIR / "pricing_model.pkl"
METRICS_PATH = ARTIFACTS_DIR / "metrics.json"
HISTORY_PATH = ARTIFACTS_DIR / "prediction_history.jsonl"

MODEL_VERSION = "pn-pricing-ensemble-v2.5"
DATASET_ORIGIN = "synthetic_campus_benchmark_v1"

CATEGORIES = [
    "School Textbooks",
    "College Textbooks",
    "Engineering Books",
    "Medical Books",
    "Competitive Exam Books",
    "Calculators",
    "Notebooks",
    "Pens and Pencils",
    "Drawing Instruments",
    "Lab Equipment",
    "Art Materials",
    "Other Educational Products",
]

CONDITIONS = ["Like New", "Excellent", "Good", "Fair", "Needs Repair"]
DEMAND_LEVELS = ["high", "medium", "low"]

CATEGORY_DEPRECIATION_RATES: Dict[str, float] = {
    "School Textbooks": 0.020,
    "College Textbooks": 0.015,
    "Engineering Books": 0.012,
    "Medical Books": 0.010,
    "Competitive Exam Books": 0.025,
    "Calculators": 0.014,
    "Notebooks": 0.030,
    "Pens and Pencils": 0.030,
    "Drawing Instruments": 0.015,
    "Lab Equipment": 0.012,
    "Art Materials": 0.020,
    "Other Educational Products": 0.018,
}

CONDITION_MULTIPLIERS: Dict[str, float] = {
    "Like New": 0.82,
    "Excellent": 0.72,
    "Good": 0.58,
    "Fair": 0.42,
    "Needs Repair": 0.22,
}

DEMAND_MULTIPLIERS: Dict[str, float] = {
    "high": 1.10,
    "medium": 1.00,
    "low": 0.90,
}


def generate_synthetic_campus_dataset(
    n_samples: int = 2400, seed: int = 42
) -> Tuple[List[Dict[str, Any]], np.ndarray]:
    """
    Generate a clearly labelled synthetic student marketplace dataset for model training
    and held-out evaluation. This is NOT claimed to be real historical transaction data.
    """
    rng = np.random.default_rng(seed)
    rows: List[Dict[str, Any]] = []
    targets: List[float] = []

    for _ in range(n_samples):
        cat = str(rng.choice(CATEGORIES))
        cond = str(rng.choice(CONDITIONS, p=[0.18, 0.28, 0.32, 0.16, 0.06]))
        demand = str(rng.choice(DEMAND_LEVELS, p=[0.25, 0.55, 0.20]))
        orig = float(np.round(rng.uniform(150.0, 5500.0) / 10.0) * 10.0)
        age = int(rng.integers(0, 42))
        has_accessories = bool(rng.random() < 0.72)
        has_packaging = bool(rng.random() < 0.35)
        damage_score = float(
            np.clip(
                {
                    "Like New": rng.uniform(0.0, 0.08),
                    "Excellent": rng.uniform(0.05, 0.18),
                    "Good": rng.uniform(0.12, 0.30),
                    "Fair": rng.uniform(0.25, 0.48),
                    "Needs Repair": rng.uniform(0.45, 0.78),
                }[cond],
                0.0,
                0.85,
            )
        )

        base_mult = CONDITION_MULTIPLIERS[cond]
        age_factor = max(math.exp(-CATEGORY_DEPRECIATION_RATES[cat] * min(age, 36)), 0.35)
        bonus = 1.0 + (0.05 if has_accessories else 0.0) + (0.05 if has_packaging else 0.0)
        damage_penalty = 1.0 - (damage_score * 0.35)
        demand_mult = DEMAND_MULTIPLIERS[demand]

        noise = float(rng.normal(1.0, 0.045))
        raw_price = orig * base_mult * age_factor * bonus * damage_penalty * demand_mult * noise
        target = float(np.clip(raw_price, max(orig * 0.10, 40.0), orig * 0.90))

        rows.append(
            {
                "category": cat,
                "condition": cond,
                "demand_level": demand,
                "original_price": orig,
                "age_months": age,
                "has_accessories": int(has_accessories),
                "has_packaging": int(has_packaging),
                "damage_score": round(damage_score, 3),
            }
        )
        targets.append(round(target, 2))

    return rows, np.array(targets, dtype=np.float64)


def _rows_to_matrix(rows: List[Dict[str, Any]]) -> np.ndarray:
    return np.array(
        [
            [
                r["category"],
                r["condition"],
                r["demand_level"],
                float(r["original_price"]),
                float(r["age_months"]),
                float(r["has_accessories"]),
                float(r["has_packaging"]),
                float(r["damage_score"]),
            ]
            for r in rows
        ],
        dtype=object,
    )


def _build_preprocessor() -> ColumnTransformer:
    return ColumnTransformer(
        transformers=[
            (
                "cat",
                OneHotEncoder(handle_unknown="ignore"),
                [0, 1, 2],
            ),
            (
                "num",
                "passthrough",
                [3, 4, 5, 6, 7],
            ),
        ]
    )


def train_and_evaluate(n_samples: int = 2400, seed: int = 42) -> Dict[str, Any]:
    """Train RandomForest + GradientBoosting ensemble and compute held-out metrics."""
    rows, y = generate_synthetic_campus_dataset(n_samples=n_samples, seed=seed)
    X = _rows_to_matrix(rows)

    X_train, X_test, y_train, y_test = train_test_split(
        X, y, test_size=0.2, random_state=seed
    )

    rf_pipeline = Pipeline(
        steps=[
            ("prep", _build_preprocessor()),
            (
                "model",
                RandomForestRegressor(
                    n_estimators=120, max_depth=14, random_state=seed, n_jobs=-1
                ),
            ),
        ]
    )
    gbr_pipeline = Pipeline(
        steps=[
            ("prep", _build_preprocessor()),
            (
                "model",
                GradientBoostingRegressor(
                    n_estimators=140, learning_rate=0.08, max_depth=4, random_state=seed
                ),
            ),
        ]
    )

    rf_pipeline.fit(X_train, y_train)
    gbr_pipeline.fit(X_train, y_train)

    rf_preds = rf_pipeline.predict(X_test)
    gbr_preds = gbr_pipeline.predict(X_test)
    ensemble_preds = 0.45 * rf_preds + 0.55 * gbr_preds

    def _metrics(y_true: np.ndarray, y_pred: np.ndarray) -> Dict[str, float]:
        mae = float(mean_absolute_error(y_true, y_pred))
        rmse = float(math.sqrt(mean_squared_error(y_true, y_pred)))
        r2 = float(r2_score(y_true, y_pred))
        return {
            "mae": round(mae, 2),
            "rmse": round(rmse, 2),
            "r2_score": round(r2, 4),
        }

    rf_metrics = _metrics(y_test, rf_preds)
    gbr_metrics = _metrics(y_test, gbr_preds)
    ens_metrics = _metrics(y_test, ensemble_preds)

    # Aggregate feature importances from RandomForest
    prep: ColumnTransformer = rf_pipeline.named_steps["prep"]
    rf_model: RandomForestRegressor = rf_pipeline.named_steps["model"]
    cat_encoder: OneHotEncoder = prep.named_transformers_["cat"]
    cat_names = list(cat_encoder.get_feature_names_out(["category", "condition", "demand"]))
    all_names = cat_names + [
        "original_price",
        "age_months",
        "has_accessories",
        "has_packaging",
        "damage_score",
    ]
    raw_imp = rf_model.feature_importances_
    grouped: Dict[str, float] = {
        "Original Purchase Price": 0.0,
        "Product Condition": 0.0,
        "Age / Usage Duration": 0.0,
        "Category & Demand": 0.0,
        "Accessories & Packaging": 0.0,
        "Damage / Wear Score": 0.0,
    }
    for name, val in zip(all_names, raw_imp):
        if name == "original_price":
            grouped["Original Purchase Price"] += float(val)
        elif name.startswith("condition_"):
            grouped["Product Condition"] += float(val)
        elif name == "age_months":
            grouped["Age / Usage Duration"] += float(val)
        elif name.startswith("category_") or name.startswith("demand_"):
            grouped["Category & Demand"] += float(val)
        elif name in ("has_accessories", "has_packaging"):
            grouped["Accessories & Packaging"] += float(val)
        elif name == "damage_score":
            grouped["Damage / Wear Score"] += float(val)

    feature_importance = [
        {"feature": k, "weight": round(v, 4)}
        for k, v in sorted(grouped.items(), key=lambda x: x[1], reverse=True)
    ]

    metadata = {
        "model_version": MODEL_VERSION,
        "dataset_origin": DATASET_ORIGIN,
        "trained_at": datetime.now(timezone.utc).isoformat(),
        "train_samples": int(len(X_train)),
        "test_samples": int(len(X_test)),
        "ensemble_weights": {"random_forest": 0.45, "gradient_boosting": 0.55},
        "models": [
            {
                "name": "Random Forest Regressor (scikit-learn)",
                **rf_metrics,
                "dataset_size": int(n_samples),
                "status": "trained",
            },
            {
                "name": "Gradient Boosting Regressor (scikit-learn)",
                **gbr_metrics,
                "dataset_size": int(n_samples),
                "status": "trained",
            },
        ],
        "ensemble_metrics": ens_metrics,
        "feature_importance": feature_importance,
    }

    ARTIFACTS_DIR.mkdir(parents=True, exist_ok=True)
    with open(MODEL_PATH, "wb") as f:
        pickle.dump({"rf": rf_pipeline, "gbr": gbr_pipeline, "metadata": metadata}, f)
    with open(METRICS_PATH, "w", encoding="utf-8") as f:
        json.dump(metadata, f, indent=2)

    return {"rf": rf_pipeline, "gbr": gbr_pipeline, "metadata": metadata}


def load_or_train_models() -> Dict[str, Any]:
    if MODEL_PATH.exists():
        try:
            with open(MODEL_PATH, "rb") as f:
                bundle = pickle.load(f)
            if isinstance(bundle, dict) and "rf" in bundle and "gbr" in bundle:
                return bundle
        except Exception:
            pass
    return train_and_evaluate()


def record_prediction_history(entry: Dict[str, Any]) -> None:
    ARTIFACTS_DIR.mkdir(parents=True, exist_ok=True)
    with open(HISTORY_PATH, "a", encoding="utf-8") as f:
        f.write(json.dumps(entry) + "\n")


def get_prediction_history(limit: int = 25) -> List[Dict[str, Any]]:
    if not HISTORY_PATH.exists():
        return []
    with open(HISTORY_PATH, "r", encoding="utf-8") as f:
        lines = [line.strip() for line in f if line.strip()]
    items = []
    for line in lines[-limit:]:
        try:
            items.append(json.loads(line))
        except json.JSONDecodeError:
            continue
    return list(reversed(items))
