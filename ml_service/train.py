"""Standalone CLI script to train and evaluate the PunarNova ML pricing ensemble."""

from pipeline import train_and_evaluate


def main() -> None:
    bundle = train_and_evaluate()
    meta = bundle["metadata"]
    print(f"Trained {meta['model_version']} on {meta['dataset_origin']}")
    print(f"Train samples: {meta['train_samples']} | Test samples: {meta['test_samples']}")
    print(f"Ensemble held-out metrics: {meta['ensemble_metrics']}")


if __name__ == "__main__":
    main()
