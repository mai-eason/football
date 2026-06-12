from __future__ import annotations

import argparse
import sys
from pathlib import Path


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


def main() -> None:
    parser = argparse.ArgumentParser(description="Generate mock match writing content.")
    parser.add_argument("--provider", choices=[provider.value for provider in LLMProvider], default="openai")
    parser.add_argument("--dry-run", action="store_true", help="Print prompt without calling any provider API.")
    args = parser.parse_args()

    match, head_to_head, odds, _players = build_mock_opening_match()
    report = PredictionEngine().predict_match(match, head_to_head=head_to_head, odds=odds)
    writer = AgentWriter(WriterConfig.from_env(LLMProvider(args.provider)))

    injuries = [
        InjuryReport(team_name=match.home_team.name, player_name="主力边锋A", status="出战成疑", impact="边路推进效率下降"),
        InjuryReport(team_name=match.away_team.name, player_name="后腰B", status="停赛", impact="中路拦截强度下降"),
    ]
    market_context = MarketContext(
        handicap_trend="亚盘从主让半球升至主让半一，主队方向热度上升。",
        odds_movement="主胜欧赔小幅下调，平赔和客胜赔付拉高。",
        money_flow="早盘资金偏向主队，临场需要观察是否继续降水。",
        public_heat="东道主揭幕战叙事带来天然热度。",
    )

    if args.dry_run:
        system_prompt, user_prompt = writer.build_prompt(
            report,
            odds=odds,
            injuries=injuries,
            market_context=market_context,
        )
        print("===== SYSTEM PROMPT =====")
        print(system_prompt)
        print("\n===== USER PROMPT =====")
        print(user_prompt)
        return

    preview = writer.generate_match_preview(
        report,
        odds=odds,
        injuries=injuries,
        market_context=market_context,
    )
    print("===== VERSION A =====")
    print(preview.version_a)
    print("\n===== VERSION B =====")
    print(preview.version_b)
    print("\n===== VERSION C =====")
    print(preview.version_c)


if __name__ == "__main__":
    main()
