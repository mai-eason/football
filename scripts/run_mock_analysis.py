from __future__ import annotations

import sys
from pathlib import Path


PROJECT_ROOT = Path(__file__).resolve().parents[1]
SRC_ROOT = PROJECT_ROOT / "src"
sys.path.insert(0, str(SRC_ROOT))

from worldcup2026_prediction_skill.mock_data import build_mock_opening_match
from worldcup2026_prediction_skill.prediction_engine import PredictionEngine
from worldcup2026_prediction_skill.reporting import format_prediction_report


def main() -> None:
    match, head_to_head, odds, _players = build_mock_opening_match()
    engine = PredictionEngine(max_goals=10, min_probability_edge=0.03, elo_blend=0.18)
    report = engine.predict_match(match, head_to_head=head_to_head, odds=odds)
    print(format_prediction_report(report, odds))


if __name__ == "__main__":
    main()
