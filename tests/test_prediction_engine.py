from __future__ import annotations

import sys
import unittest
from pathlib import Path


PROJECT_ROOT = Path(__file__).resolve().parents[1]
SRC_ROOT = PROJECT_ROOT / "src"
sys.path.insert(0, str(SRC_ROOT))

from worldcup2026_prediction_skill.mock_data import build_mock_opening_match
from worldcup2026_prediction_skill.prediction_engine import PredictionEngine


class PredictionEngineTests(unittest.TestCase):
    def test_probabilities_sum_to_one(self) -> None:
        match, head_to_head, odds, _players = build_mock_opening_match()
        report = PredictionEngine().predict_match(match, head_to_head=head_to_head, odds=odds)

        self.assertAlmostEqual(report.outcome_probabilities.total, 1.0, places=6)
        self.assertGreater(report.expected_goals.home, 0)
        self.assertGreater(report.expected_goals.away, 0)

    def test_mock_data_produces_value_candidates(self) -> None:
        match, head_to_head, odds, _players = build_mock_opening_match()
        report = PredictionEngine(min_probability_edge=0.03).predict_match(
            match,
            head_to_head=head_to_head,
            odds=odds,
        )

        self.assertTrue(report.value_bets)
        self.assertTrue(all(bet.expected_roi > 0 for bet in report.value_bets))


if __name__ == "__main__":
    unittest.main()
