---
name: worldcup2026-prediction-skill
description: Predict FIFA World Cup 2026 match outcomes, analyze football team/player/match/odds data, and identify model-vs-market betting value using Poisson and Elo-style signals.
---

# World Cup 2026 Prediction Skill

Use this skill for World Cup 2026 match prediction, professional football data analysis, and betting-value research workflows.

Core workflow:

1. Model teams, players, matches, head-to-head records, and odds snapshots with `worldcup2026_prediction_skill.models`.
2. Run `PredictionEngine.predict_match(...)` from `worldcup2026_prediction_skill.prediction_engine`.
3. Compare model probabilities against no-vig bookmaker implied probabilities.
4. Treat any betting output as analytical assistance only, not financial advice.

Useful commands:

```powershell
python scripts/run_mock_analysis.py
python scripts/run_mock_writer.py --dry-run
python scripts/export_json_schema.py
python -m unittest discover -s tests
```
