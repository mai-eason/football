"""Mock data for the 2026 World Cup opening-match style scenario."""

from __future__ import annotations

from datetime import datetime, timezone

from .models import (
    AsianHandicapOdds,
    Confederation,
    EuropeanOdds,
    HeadToHead,
    Match,
    MatchStage,
    OddsSnapshot,
    OverUnderOdds,
    Player,
    PlayerPosition,
    Team,
    TeamStats,
)


def build_mock_opening_match() -> tuple[Match, HeadToHead, OddsSnapshot, tuple[Player, ...]]:
    """Return mock Mexico vs invited-opponent data for algorithm smoke testing."""

    mexico = Team(
        team_id="team-mexico",
        name="墨西哥",
        fifa_code="MEX",
        country="Mexico",
        confederation=Confederation.CONCACAF,
        fifa_rank=15,
        elo_rating=1785,
        is_host=True,
        stats=TeamStats(
            matches_played=12,
            goals_for=19,
            goals_against=11,
            wins=7,
            draws=3,
            losses=2,
            recent_results=("W", "D", "W", "W", "L"),
        ),
    )
    opponent = Team(
        team_id="team-invitee-a",
        name="模拟对手队",
        fifa_code="TBD",
        country="To Be Determined",
        confederation=Confederation.OFC,
        fifa_rank=62,
        elo_rating=1605,
        stats=TeamStats(
            matches_played=12,
            goals_for=13,
            goals_against=16,
            wins=4,
            draws=4,
            losses=4,
            recent_results=("D", "W", "L", "D", "W"),
        ),
    )

    match = Match(
        match_id="wc2026-opening-mock",
        tournament="FIFA World Cup 2026",
        stage=MatchStage.GROUP,
        home_team=mexico,
        away_team=opponent,
        kickoff_utc=datetime(2026, 6, 11, 19, 0, tzinfo=timezone.utc),
        venue="Estadio Azteca",
        city="Mexico City",
        country="Mexico",
    )

    head_to_head = HeadToHead(
        home_team_id=mexico.team_id,
        away_team_id=opponent.team_id,
        matches_played=4,
        home_wins=2,
        draws=1,
        away_wins=1,
        home_goals=6,
        away_goals=4,
        recent_scorelines=("2-1", "1-1", "0-1", "3-1"),
    )

    odds = OddsSnapshot(
        match_id=match.match_id,
        bookmaker="MockBook Analytics",
        captured_at_utc=datetime(2026, 6, 1, 12, 0, tzinfo=timezone.utc),
        european=EuropeanOdds(home_win=1.95, draw=3.35, away_win=4.10),
        asian_handicap=AsianHandicapOdds(home_handicap=-0.75, home_odds=2.08, away_odds=1.82),
        over_under=OverUnderOdds(total_goals_line=2.5, over_odds=2.05, under_odds=1.82),
    )

    players = (
        Player(
            player_id="mex-fw-01",
            name="Mock Mexico Forward",
            team_id=mexico.team_id,
            position=PlayerPosition.FORWARD,
            age=27,
            club="Mock Club",
            caps=48,
            goals=17,
            expected_goals_per90=0.42,
        ),
        Player(
            player_id="opp-gk-01",
            name="Mock Opponent Goalkeeper",
            team_id=opponent.team_id,
            position=PlayerPosition.GOALKEEPER,
            age=30,
            club="Mock FC",
            caps=35,
            goals=0,
        ),
    )

    return match, head_to_head, odds, players
