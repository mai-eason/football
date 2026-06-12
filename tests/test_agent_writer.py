from __future__ import annotations

import json
import sys
import unittest
from pathlib import Path
from typing import Any, Mapping


PROJECT_ROOT = Path(__file__).resolve().parents[1]
SRC_ROOT = PROJECT_ROOT / "src"
sys.path.insert(0, str(SRC_ROOT))

from worldcup2026_prediction_skill.agent_writer import (
    AgentWriter,
    InjuryReport,
    LLMProvider,
    MarketContext,
    WriterConfig,
)
from worldcup2026_prediction_skill.mock_data import build_mock_opening_match
from worldcup2026_prediction_skill.prediction_engine import PredictionEngine


def _mock_report():
    match, head_to_head, odds, _players = build_mock_opening_match()
    report = PredictionEngine().predict_match(match, head_to_head=head_to_head, odds=odds)
    return report, odds


class AgentWriterTests(unittest.TestCase):
    def test_prompt_contains_three_required_versions_and_context(self) -> None:
        report, odds = _mock_report()
        writer = AgentWriter(WriterConfig(provider=LLMProvider.OPENAI, api_key="test", model="test-model"))

        _system_prompt, user_prompt = writer.build_prompt(
            report,
            odds=odds,
            injuries=[InjuryReport("墨西哥", "主力边锋A", "出战成疑", "边路爆点下降")],
            market_context=MarketContext(handicap_trend="亚盘从半球升至半一"),
        )

        self.assertIn("version_a", user_prompt)
        self.assertIn("版本 A", user_prompt)
        self.assertIn("版本 B", user_prompt)
        self.assertIn("版本 C", user_prompt)
        self.assertIn("outcome_probabilities", user_prompt)
        self.assertIn("亚盘从半球升至半一", user_prompt)
        self.assertIn('"player_name": "主力边锋A"', user_prompt)

    def test_openai_compatible_call_shape(self) -> None:
        report, odds = _mock_report()
        calls: list[tuple[str, Mapping[str, str], Mapping[str, Any], float]] = []

        def fake_post(
            url: str,
            headers: Mapping[str, str],
            payload: Mapping[str, Any],
            timeout: float,
        ) -> Mapping[str, Any]:
            calls.append((url, headers, payload, timeout))
            return {
                "choices": [
                    {
                        "message": {
                            "content": json.dumps(
                                {
                                    "version_a": "A 专业分析",
                                    "version_b": "B 爆款文案",
                                    "version_c": "C 风险提示",
                                },
                                ensure_ascii=False,
                            )
                        }
                    }
                ]
            }

        writer = AgentWriter(
            WriterConfig(
                provider=LLMProvider.OPENAI,
                api_key="openai-key",
                model="unit-model",
                base_url="https://example.test/v1",
            ),
            post_json=fake_post,
        )
        preview = writer.generate_match_preview(report, odds=odds)

        self.assertEqual(preview.version_a, "A 专业分析")
        self.assertEqual(calls[0][0], "https://example.test/v1/chat/completions")
        self.assertEqual(calls[0][1]["Authorization"], "Bearer openai-key")
        self.assertEqual(calls[0][2]["model"], "unit-model")
        self.assertIn("max_completion_tokens", calls[0][2])

    def test_anthropic_call_shape(self) -> None:
        report, odds = _mock_report()
        calls: list[tuple[str, Mapping[str, str], Mapping[str, Any], float]] = []

        def fake_post(
            url: str,
            headers: Mapping[str, str],
            payload: Mapping[str, Any],
            timeout: float,
        ) -> Mapping[str, Any]:
            calls.append((url, headers, payload, timeout))
            return {
                "content": [
                    {
                        "type": "text",
                        "text": json.dumps(
                            {
                                "version_a": "A 专业分析",
                                "version_b": "B 爆款文案",
                                "version_c": "C 风险提示",
                            },
                            ensure_ascii=False,
                        ),
                    }
                ]
            }

        writer = AgentWriter(
            WriterConfig(
                provider=LLMProvider.ANTHROPIC,
                api_key="anthropic-key",
                model="unit-claude",
                base_url="https://anthropic.test",
            ),
            post_json=fake_post,
        )
        preview = writer.generate_match_preview(report, odds=odds)

        self.assertEqual(preview.version_c, "C 风险提示")
        self.assertEqual(calls[0][0], "https://anthropic.test/v1/messages")
        self.assertEqual(calls[0][1]["x-api-key"], "anthropic-key")
        self.assertEqual(calls[0][1]["anthropic-version"], "2023-06-01")
        self.assertIn("system", calls[0][2])


if __name__ == "__main__":
    unittest.main()
