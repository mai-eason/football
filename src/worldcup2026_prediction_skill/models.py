"""Domain models for World Cup prediction and odds analysis.

The module intentionally uses standard-library dataclasses rather than a web
framework model layer. That keeps the prediction core portable, while the JSON
Schema in ``json_schema.py`` can be shared with API and frontend layers.
"""

from __future__ import annotations

from dataclasses import dataclass, fields, is_dataclass
from datetime import datetime, timezone
from enum import Enum
from typing import Any


class SerializableMixin:
    """Small JSON-ready serializer for frozen dataclasses and enums."""

    def to_dict(self) -> dict[str, Any]:
        return _json_ready(self)


class Confederation(str, Enum):
    AFC = "AFC"
    CAF = "CAF"
    CONCACAF = "CONCACAF"
    CONMEBOL = "CONMEBOL"
    OFC = "OFC"
    UEFA = "UEFA"


class PlayerPosition(str, Enum):
    GOALKEEPER = "GK"
    DEFENDER = "DF"
    MIDFIELDER = "MF"
    FORWARD = "FW"


class MatchStage(str, Enum):
    GROUP = "group"
    ROUND_OF_32 = "round_of_32"
    ROUND_OF_16 = "round_of_16"
    QUARTER_FINAL = "quarter_final"
    SEMI_FINAL = "semi_final"
    THIRD_PLACE = "third_place"
    FINAL = "final"


class MatchStatus(str, Enum):
    SCHEDULED = "scheduled"
    LIVE = "live"
    FINISHED = "finished"
    POSTPONED = "postponed"
    CANCELLED = "cancelled"


def _require_positive(value: float, field_name: str) -> None:
    if value <= 0:
        raise ValueError(f"{field_name} must be positive")


def _require_probability(value: float, field_name: str) -> None:
    if not 0 <= value <= 1:
        raise ValueError(f"{field_name} must be between 0 and 1")


def _json_ready(value: Any) -> Any:
    if isinstance(value, Enum):
        return value.value
    if isinstance(value, datetime):
        return value.astimezone(timezone.utc).isoformat().replace("+00:00", "Z")
    if is_dataclass(value):
        return {field.name: _json_ready(getattr(value, field.name)) for field in fields(value)}
    if isinstance(value, (list, tuple)):
        return [_json_ready(item) for item in value]
    if isinstance(value, dict):
        return {str(key): _json_ready(item) for key, item in value.items()}
    return value


@dataclass(frozen=True)
class TeamStats(SerializableMixin):
    matches_played: int
    goals_for: int
    goals_against: int
    wins: int
    draws: int
    losses: int
    recent_results: tuple[str, ...] = ()

    def __post_init__(self) -> None:
        if self.matches_played < 0:
            raise ValueError("matches_played must be non-negative")
        if self.wins + self.draws + self.losses > self.matches_played:
            raise ValueError("wins + draws + losses cannot exceed matches_played")
        if any(result not in {"W", "D", "L"} for result in self.recent_results):
            raise ValueError("recent_results must contain only W, D, or L")

    @property
    def goals_for_per_match(self) -> float:
        return self.goals_for / self.matches_played if self.matches_played else 1.25

    @property
    def goals_against_per_match(self) -> float:
        return self.goals_against / self.matches_played if self.matches_played else 1.25

    @property
    def win_rate(self) -> float:
        return self.wins / self.matches_played if self.matches_played else 0.0

    @property
    def recent_win_rate(self) -> float:
        if not self.recent_results:
            return self.win_rate
        points = {"W": 1.0, "D": 0.5, "L": 0.0}
        return sum(points[result] for result in self.recent_results) / len(self.recent_results)


@dataclass(frozen=True)
class Team(SerializableMixin):
    team_id: str
    name: str
    fifa_code: str
    country: str
    confederation: Confederation
    fifa_rank: int
    elo_rating: float
    stats: TeamStats
    is_host: bool = False

    def __post_init__(self) -> None:
        if self.fifa_rank <= 0:
            raise ValueError("fifa_rank must be positive")
        _require_positive(self.elo_rating, "elo_rating")


@dataclass(frozen=True)
class Player(SerializableMixin):
    player_id: str
    name: str
    team_id: str
    position: PlayerPosition
    age: int
    club: str | None = None
    caps: int = 0
    goals: int = 0
    expected_goals_per90: float | None = None

    def __post_init__(self) -> None:
        if self.age <= 0:
            raise ValueError("age must be positive")
        if self.caps < 0 or self.goals < 0:
            raise ValueError("caps and goals must be non-negative")
        if self.expected_goals_per90 is not None and self.expected_goals_per90 < 0:
            raise ValueError("expected_goals_per90 must be non-negative")


@dataclass(frozen=True)
class Match(SerializableMixin):
    match_id: str
    tournament: str
    stage: MatchStage
    home_team: Team
    away_team: Team
    kickoff_utc: datetime
    venue: str
    city: str
    country: str
    status: MatchStatus = MatchStatus.SCHEDULED
    home_score: int | None = None
    away_score: int | None = None

    def __post_init__(self) -> None:
        if self.kickoff_utc.tzinfo is None:
            raise ValueError("kickoff_utc must be timezone-aware")
        if (self.home_score is None) != (self.away_score is None):
            raise ValueError("home_score and away_score must be set together")
        if self.home_score is not None and (self.home_score < 0 or self.away_score < 0):
            raise ValueError("scores must be non-negative")


@dataclass(frozen=True)
class HeadToHead(SerializableMixin):
    home_team_id: str
    away_team_id: str
    matches_played: int
    home_wins: int
    draws: int
    away_wins: int
    home_goals: int
    away_goals: int
    recent_scorelines: tuple[str, ...] = ()

    def __post_init__(self) -> None:
        if self.matches_played < 0:
            raise ValueError("matches_played must be non-negative")
        if self.home_wins + self.draws + self.away_wins > self.matches_played:
            raise ValueError("head-to-head outcome counts cannot exceed matches_played")

    @property
    def home_points_share(self) -> float:
        if not self.matches_played:
            return 0.5
        points = (self.home_wins * 3) + self.draws
        return points / (self.matches_played * 3)


@dataclass(frozen=True)
class EuropeanOdds(SerializableMixin):
    home_win: float
    draw: float
    away_win: float

    def __post_init__(self) -> None:
        _require_positive(self.home_win, "home_win")
        _require_positive(self.draw, "draw")
        _require_positive(self.away_win, "away_win")


@dataclass(frozen=True)
class AsianHandicapOdds(SerializableMixin):
    home_handicap: float
    home_odds: float
    away_odds: float

    def __post_init__(self) -> None:
        _require_positive(self.home_odds, "home_odds")
        _require_positive(self.away_odds, "away_odds")


@dataclass(frozen=True)
class OverUnderOdds(SerializableMixin):
    total_goals_line: float
    over_odds: float
    under_odds: float

    def __post_init__(self) -> None:
        _require_positive(self.total_goals_line, "total_goals_line")
        _require_positive(self.over_odds, "over_odds")
        _require_positive(self.under_odds, "under_odds")


@dataclass(frozen=True)
class OddsSnapshot(SerializableMixin):
    match_id: str
    bookmaker: str
    captured_at_utc: datetime
    european: EuropeanOdds
    asian_handicap: AsianHandicapOdds
    over_under: OverUnderOdds

    def __post_init__(self) -> None:
        if self.captured_at_utc.tzinfo is None:
            raise ValueError("captured_at_utc must be timezone-aware")
