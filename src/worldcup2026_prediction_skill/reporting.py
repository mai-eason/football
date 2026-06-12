"""Human-readable reporting helpers for prediction output."""

from __future__ import annotations

from .models import OddsSnapshot
from .prediction_engine import PredictionReport


def format_prediction_report(report: PredictionReport, odds: OddsSnapshot) -> str:
    match = report.match
    probs = report.outcome_probabilities
    fair_odds = probs.fair_odds()

    lines = [
        "=" * 78,
        "2026 世界杯预测智能体 - Mock 揭幕战分析报告",
        "=" * 78,
        f"比赛: {match.home_team.name} vs {match.away_team.name}",
        f"场地: {match.venue}, {match.city}, {match.country}",
        f"开球时间(UTC): {match.kickoff_utc.isoformat()}",
        "",
        "[基础强弱信号]",
        f"- {match.home_team.name}: FIFA 排名 {match.home_team.fifa_rank}, Elo {match.home_team.elo_rating:.0f}, "
        f"近期胜率 {match.home_team.stats.recent_win_rate:.1%}, 场均进/失球 "
        f"{match.home_team.stats.goals_for_per_match:.2f}/{match.home_team.stats.goals_against_per_match:.2f}",
        f"- {match.away_team.name}: FIFA 排名 {match.away_team.fifa_rank}, Elo {match.away_team.elo_rating:.0f}, "
        f"近期胜率 {match.away_team.stats.recent_win_rate:.1%}, 场均进/失球 "
        f"{match.away_team.stats.goals_for_per_match:.2f}/{match.away_team.stats.goals_against_per_match:.2f}",
        "",
        "[模型输出]",
        f"- 预期进球 xG: {match.home_team.name} {report.expected_goals.home:.2f} - "
        f"{report.expected_goals.away:.2f} {match.away_team.name}",
        f"- 胜平负概率: 主胜 {probs.home_win:.1%} | 平局 {probs.draw:.1%} | 客胜 {probs.away_win:.1%}",
        f"- 模型公平欧赔: 主胜 {fair_odds['home_win']:.2f} | 平局 {fair_odds['draw']:.2f} | "
        f"客胜 {fair_odds['away_win']:.2f}",
        "",
        "[最可能比分]",
    ]

    for scoreline in report.top_scorelines:
        lines.append(
            f"- {scoreline.home_goals}-{scoreline.away_goals}: {scoreline.probability:.1%}"
        )

    lines.extend(
        [
            "",
            "[博彩公司盘口 - Mock]",
            f"- 欧指: 主胜 {odds.european.home_win:.2f}, 平 {odds.european.draw:.2f}, 客胜 {odds.european.away_win:.2f}",
            f"- 亚指: {match.home_team.name} {odds.asian_handicap.home_handicap:+.2f} "
            f"@ {odds.asian_handicap.home_odds:.2f}; {match.away_team.name} "
            f"{-odds.asian_handicap.home_handicap:+.2f} @ {odds.asian_handicap.away_odds:.2f}",
            f"- 大小球: {odds.over_under.total_goals_line:g} 球, 大 @ {odds.over_under.over_odds:.2f}, "
            f"小 @ {odds.over_under.under_odds:.2f}",
            "",
            "[Value Bet 扫描]",
        ]
    )

    if report.value_bets:
        for bet in report.value_bets:
            line_suffix = "" if bet.line is None else f" | 盘口 {bet.line:+g}"
            lines.append(
                f"- {bet.market} | {bet.selection}{line_suffix} | 赔率 {bet.offered_odds:.2f} | "
                f"模型概率 {bet.model_probability:.1%} vs 去水隐含概率 {bet.bookmaker_implied_probability:.1%} | "
                f"偏差 +{bet.probability_edge:.1%} | 期望 ROI {bet.expected_roi:.1%}"
            )
            lines.append(f"  说明: {bet.notes}")
    else:
        lines.append("- 暂未发现满足阈值的正期望投注价值。")

    lines.extend(
        [
            "",
            "[模型备注]",
            *[f"- {note}" for note in report.model_notes],
            "",
            "免责声明: 本报告仅用于数据建模和投注研究，不构成投注建议或收益承诺。",
            "=" * 78,
        ]
    )
    return "\n".join(lines)
