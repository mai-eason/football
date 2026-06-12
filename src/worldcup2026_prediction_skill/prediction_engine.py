"""Prediction and betting-value analysis engine."""

from __future__ import annotations

from dataclasses import dataclass
from math import ceil, exp, factorial, floor
from typing import Iterable

from .models import HeadToHead, Match, OddsSnapshot, SerializableMixin, Team


ScoreMatrix = dict[tuple[int, int], float]


@dataclass(frozen=True)
class ExpectedGoals(SerializableMixin):
    home: float
    away: float


@dataclass(frozen=True)
class OutcomeProbabilities(SerializableMixin):
    home_win: float
    draw: float
    away_win: float

    @property
    def total(self) -> float:
        return self.home_win + self.draw + self.away_win

    def fair_odds(self) -> dict[str, float]:
        return {
            "home_win": _safe_fair_odds(self.home_win),
            "draw": _safe_fair_odds(self.draw),
            "away_win": _safe_fair_odds(self.away_win),
        }


@dataclass(frozen=True)
class ScorelineProbability(SerializableMixin):
    home_goals: int
    away_goals: int
    probability: float


@dataclass(frozen=True)
class ValueBet(SerializableMixin):
    market: str
    selection: str
    line: float | None
    offered_odds: float
    bookmaker_implied_probability: float
    model_probability: float
    probability_edge: float
    expected_roi: float
    verdict: str
    notes: str


@dataclass(frozen=True)
class PredictionReport(SerializableMixin):
    match: Match
    expected_goals: ExpectedGoals
    outcome_probabilities: OutcomeProbabilities
    top_scorelines: tuple[ScorelineProbability, ...]
    value_bets: tuple[ValueBet, ...]
    model_notes: tuple[str, ...]


@dataclass(frozen=True)
class _SettlementFractions:
    win: float
    push: float
    loss: float

    @property
    def win_equivalent_probability(self) -> float:
        return self.win + (self.push * 0.5)


class PredictionEngine:
    """Poisson-first match prediction engine with value-bet scanning."""

    def __init__(
        self,
        max_goals: int = 10,
        min_probability_edge: float = 0.03,
        elo_blend: float = 0.18,
    ) -> None:
        if max_goals < 5:
            raise ValueError("max_goals should be at least 5")
        if not 0 <= min_probability_edge <= 1:
            raise ValueError("min_probability_edge must be between 0 and 1")
        if not 0 <= elo_blend <= 1:
            raise ValueError("elo_blend must be between 0 and 1")
        self.max_goals = max_goals
        self.min_probability_edge = min_probability_edge
        self.elo_blend = elo_blend

    def predict_match(
        self,
        match: Match,
        *,
        head_to_head: HeadToHead | None = None,
        odds: OddsSnapshot | None = None,
    ) -> PredictionReport:
        expected_goals = self._estimate_expected_goals(match, head_to_head)
        matrix = self._score_matrix(expected_goals.home, expected_goals.away)
        poisson_probabilities = self._outcome_probabilities(matrix)
        probabilities = self._blend_with_elo(match, poisson_probabilities)
        top_scorelines = self._top_scorelines(matrix)
        value_bets = self._find_value_bets(match, probabilities, matrix, odds) if odds else ()

        notes = (
            "Poisson model uses attack strength, defensive weakness, recent form, FIFA rank, Elo rating, and host/home adjustment.",
            "Elo blend nudges win/loss distribution while preserving the Poisson draw baseline.",
            "Value Bet is flagged only when model probability exceeds no-vig implied probability and expected ROI is positive.",
        )

        return PredictionReport(
            match=match,
            expected_goals=expected_goals,
            outcome_probabilities=probabilities,
            top_scorelines=top_scorelines,
            value_bets=value_bets,
            model_notes=notes,
        )

    def _estimate_expected_goals(
        self,
        match: Match,
        head_to_head: HeadToHead | None,
    ) -> ExpectedGoals:
        home = self._team_expected_goals(match.home_team, match.away_team, is_home=True)
        away = self._team_expected_goals(match.away_team, match.home_team, is_home=False)

        if head_to_head and head_to_head.matches_played:
            h2h_home_strength = _clamp((head_to_head.home_points_share - 0.5) * 0.14, -0.06, 0.06)
            h2h_goal_delta = _clamp(
                (head_to_head.home_goals - head_to_head.away_goals)
                / max(head_to_head.matches_played, 1)
                * 0.035,
                -0.05,
                0.05,
            )
            home *= 1 + h2h_home_strength + h2h_goal_delta
            away *= 1 - h2h_home_strength - h2h_goal_delta

        return ExpectedGoals(home=round(_clamp(home, 0.2, 4.2), 3), away=round(_clamp(away, 0.2, 4.2), 3))

    def _team_expected_goals(self, team: Team, opponent: Team, *, is_home: bool) -> float:
        attack_strength = team.stats.goals_for_per_match
        opponent_defense_weakness = opponent.stats.goals_against_per_match
        base = (attack_strength * 0.58) + (opponent_defense_weakness * 0.42)

        elo_delta = team.elo_rating - opponent.elo_rating
        elo_factor = 10 ** (elo_delta / 1800)

        rank_gap = opponent.fifa_rank - team.fifa_rank
        rank_factor = 1 + _clamp(rank_gap * 0.006, -0.18, 0.18)

        form_gap = team.stats.recent_win_rate - opponent.stats.recent_win_rate
        form_factor = 1 + _clamp(form_gap * 0.14, -0.10, 0.10)

        home_factor = 1.08 if is_home else 0.98
        host_factor = 1.04 if team.is_host else 1.0

        return base * elo_factor * rank_factor * form_factor * home_factor * host_factor

    def _score_matrix(self, home_xg: float, away_xg: float) -> ScoreMatrix:
        home_probs = [_poisson_probability(home_xg, goals) for goals in range(self.max_goals + 1)]
        away_probs = [_poisson_probability(away_xg, goals) for goals in range(self.max_goals + 1)]

        matrix = {
            (home_goals, away_goals): home_prob * away_prob
            for home_goals, home_prob in enumerate(home_probs)
            for away_goals, away_prob in enumerate(away_probs)
        }
        total_mass = sum(matrix.values())
        return {score: probability / total_mass for score, probability in matrix.items()}

    def _outcome_probabilities(self, matrix: ScoreMatrix) -> OutcomeProbabilities:
        home_win = sum(prob for (home, away), prob in matrix.items() if home > away)
        draw = sum(prob for (home, away), prob in matrix.items() if home == away)
        away_win = sum(prob for (home, away), prob in matrix.items() if home < away)
        return _normalize_outcomes(home_win, draw, away_win)

    def _blend_with_elo(self, match: Match, poisson: OutcomeProbabilities) -> OutcomeProbabilities:
        home_advantage = 55 if match.home_team.is_host else 35
        elo_home = 1 / (1 + 10 ** (-(match.home_team.elo_rating - match.away_team.elo_rating + home_advantage) / 400))
        non_draw_mass = max(1 - poisson.draw, 0)
        elo_home_win = non_draw_mass * elo_home
        elo_away_win = non_draw_mass * (1 - elo_home)

        home_win = ((1 - self.elo_blend) * poisson.home_win) + (self.elo_blend * elo_home_win)
        draw = poisson.draw
        away_win = ((1 - self.elo_blend) * poisson.away_win) + (self.elo_blend * elo_away_win)
        return _normalize_outcomes(home_win, draw, away_win)

    def _top_scorelines(self, matrix: ScoreMatrix, limit: int = 6) -> tuple[ScorelineProbability, ...]:
        ranked = sorted(matrix.items(), key=lambda item: item[1], reverse=True)[:limit]
        return tuple(
            ScorelineProbability(home_goals=score[0], away_goals=score[1], probability=round(probability, 4))
            for score, probability in ranked
        )

    def _find_value_bets(
        self,
        match: Match,
        probabilities: OutcomeProbabilities,
        matrix: ScoreMatrix,
        odds: OddsSnapshot,
    ) -> tuple[ValueBet, ...]:
        candidates: list[ValueBet] = []
        candidates.extend(self._european_value_bets(match, probabilities, odds))
        candidates.extend(self._asian_handicap_value_bets(match, matrix, odds))
        candidates.extend(self._over_under_value_bets(matrix, odds))
        candidates.sort(key=lambda bet: bet.expected_roi, reverse=True)
        return tuple(candidates)

    def _european_value_bets(
        self,
        match: Match,
        probabilities: OutcomeProbabilities,
        odds: OddsSnapshot,
    ) -> Iterable[ValueBet]:
        book_probs = _no_vig_probabilities(
            {
                "home_win": odds.european.home_win,
                "draw": odds.european.draw,
                "away_win": odds.european.away_win,
            }
        )
        selections = {
            "home_win": (f"主胜 {match.home_team.name}", probabilities.home_win, odds.european.home_win),
            "draw": ("平局", probabilities.draw, odds.european.draw),
            "away_win": (f"客胜 {match.away_team.name}", probabilities.away_win, odds.european.away_win),
        }

        for key, (selection, model_probability, offered_odds) in selections.items():
            value_bet = self._build_value_bet(
                market="欧指 1X2",
                selection=selection,
                line=None,
                offered_odds=offered_odds,
                bookmaker_probability=book_probs[key],
                model_probability=model_probability,
                expected_roi=(model_probability * offered_odds) - 1,
                notes="No-vig implied probability is normalized across home/draw/away odds.",
            )
            if value_bet:
                yield value_bet

    def _asian_handicap_value_bets(
        self,
        match: Match,
        matrix: ScoreMatrix,
        odds: OddsSnapshot,
    ) -> Iterable[ValueBet]:
        line = odds.asian_handicap.home_handicap
        book_probs = _no_vig_probabilities(
            {
                "home": odds.asian_handicap.home_odds,
                "away": odds.asian_handicap.away_odds,
            }
        )
        for side, selection, offered_odds in (
            ("home", f"{match.home_team.name} {line:+.2f}", odds.asian_handicap.home_odds),
            ("away", f"{match.away_team.name} {-line:+.2f}", odds.asian_handicap.away_odds),
        ):
            fractions = _asian_handicap_fractions(matrix, line, side)
            expected_roi = (fractions.win * (offered_odds - 1)) - fractions.loss
            value_bet = self._build_value_bet(
                market="亚指 Asian Handicap",
                selection=selection,
                line=line if side == "home" else -line,
                offered_odds=offered_odds,
                bookmaker_probability=book_probs[side],
                model_probability=fractions.win_equivalent_probability,
                expected_roi=expected_roi,
                notes=f"Win={fractions.win:.1%}, Push={fractions.push:.1%}, Loss={fractions.loss:.1%}.",
            )
            if value_bet:
                yield value_bet

    def _over_under_value_bets(
        self,
        matrix: ScoreMatrix,
        odds: OddsSnapshot,
    ) -> Iterable[ValueBet]:
        line = odds.over_under.total_goals_line
        book_probs = _no_vig_probabilities({"over": odds.over_under.over_odds, "under": odds.over_under.under_odds})
        for side, selection, offered_odds in (
            ("over", f"大于 {line:g} 球", odds.over_under.over_odds),
            ("under", f"小于 {line:g} 球", odds.over_under.under_odds),
        ):
            fractions = _total_goals_fractions(matrix, line, side)
            expected_roi = (fractions.win * (offered_odds - 1)) - fractions.loss
            value_bet = self._build_value_bet(
                market="大小球 Over/Under",
                selection=selection,
                line=line,
                offered_odds=offered_odds,
                bookmaker_probability=book_probs[side],
                model_probability=fractions.win_equivalent_probability,
                expected_roi=expected_roi,
                notes=f"Win={fractions.win:.1%}, Push={fractions.push:.1%}, Loss={fractions.loss:.1%}.",
            )
            if value_bet:
                yield value_bet

    def _build_value_bet(
        self,
        *,
        market: str,
        selection: str,
        line: float | None,
        offered_odds: float,
        bookmaker_probability: float,
        model_probability: float,
        expected_roi: float,
        notes: str,
    ) -> ValueBet | None:
        probability_edge = model_probability - bookmaker_probability
        if probability_edge < self.min_probability_edge or expected_roi <= 0:
            return None
        return ValueBet(
            market=market,
            selection=selection,
            line=line,
            offered_odds=round(offered_odds, 3),
            bookmaker_implied_probability=round(bookmaker_probability, 4),
            model_probability=round(model_probability, 4),
            probability_edge=round(probability_edge, 4),
            expected_roi=round(expected_roi, 4),
            verdict="VALUE",
            notes=notes,
        )


def _poisson_probability(lam: float, goals: int) -> float:
    return (exp(-lam) * (lam**goals)) / factorial(goals)


def _safe_fair_odds(probability: float) -> float:
    return round(1 / probability, 3) if probability > 0 else float("inf")


def _clamp(value: float, lower: float, upper: float) -> float:
    return max(lower, min(upper, value))


def _normalize_outcomes(home_win: float, draw: float, away_win: float) -> OutcomeProbabilities:
    total = home_win + draw + away_win
    return OutcomeProbabilities(home_win=home_win / total, draw=draw / total, away_win=away_win / total)


def _no_vig_probabilities(decimal_odds: dict[str, float]) -> dict[str, float]:
    raw = {key: 1 / odds for key, odds in decimal_odds.items()}
    overround = sum(raw.values())
    return {key: probability / overround for key, probability in raw.items()}


def _split_quarter_line(line: float) -> tuple[float, ...]:
    rounded = round(line * 4) / 4
    if abs(rounded - line) > 1e-9:
        return (line,)
    quarter_units = round(rounded * 4)
    if quarter_units % 2 == 0:
        return (rounded,)
    return (floor(rounded * 2) / 2, ceil(rounded * 2) / 2)


def _asian_handicap_fractions(matrix: ScoreMatrix, home_line: float, side: str) -> _SettlementFractions:
    split_lines = _split_quarter_line(home_line if side == "home" else -home_line)
    win = push = loss = 0.0

    for (home_goals, away_goals), probability in matrix.items():
        side_goals, opponent_goals = (home_goals, away_goals) if side == "home" else (away_goals, home_goals)
        for line in split_lines:
            adjusted_margin = side_goals + line - opponent_goals
            stake_fraction = probability / len(split_lines)
            if adjusted_margin > 0:
                win += stake_fraction
            elif adjusted_margin == 0:
                push += stake_fraction
            else:
                loss += stake_fraction

    return _SettlementFractions(win=win, push=push, loss=loss)


def _total_goals_fractions(matrix: ScoreMatrix, line: float, side: str) -> _SettlementFractions:
    split_lines = _split_quarter_line(line)
    win = push = loss = 0.0

    for (home_goals, away_goals), probability in matrix.items():
        total_goals = home_goals + away_goals
        for split_line in split_lines:
            adjusted_margin = total_goals - split_line if side == "over" else split_line - total_goals
            stake_fraction = probability / len(split_lines)
            if adjusted_margin > 0:
                win += stake_fraction
            elif adjusted_margin == 0:
                push += stake_fraction
            else:
                loss += stake_fraction

    return _SettlementFractions(win=win, push=push, loss=loss)
