"""JSON Schema definitions for the prediction domain model."""

from __future__ import annotations

from copy import deepcopy
from typing import Any


WORLD_CUP_2026_SCHEMA: dict[str, Any] = {
    "$schema": "https://json-schema.org/draft/2020-12/schema",
    "$id": "https://worldcup.youliaoyun.com/schemas/worldcup2026-prediction.schema.json",
    "title": "WorldCup2026PredictionSkill",
    "type": "object",
    "additionalProperties": False,
    "properties": {
        "teams": {"type": "array", "items": {"$ref": "#/$defs/Team"}},
        "players": {"type": "array", "items": {"$ref": "#/$defs/Player"}},
        "matches": {"type": "array", "items": {"$ref": "#/$defs/Match"}},
        "head_to_head": {"type": "array", "items": {"$ref": "#/$defs/HeadToHead"}},
        "odds": {"type": "array", "items": {"$ref": "#/$defs/OddsSnapshot"}},
    },
    "$defs": {
        "Confederation": {
            "type": "string",
            "enum": ["AFC", "CAF", "CONCACAF", "CONMEBOL", "OFC", "UEFA"],
        },
        "PlayerPosition": {"type": "string", "enum": ["GK", "DF", "MF", "FW"]},
        "MatchStage": {
            "type": "string",
            "enum": [
                "group",
                "round_of_32",
                "round_of_16",
                "quarter_final",
                "semi_final",
                "third_place",
                "final",
            ],
        },
        "MatchStatus": {
            "type": "string",
            "enum": ["scheduled", "live", "finished", "postponed", "cancelled"],
        },
        "TeamStats": {
            "type": "object",
            "additionalProperties": False,
            "required": [
                "matches_played",
                "goals_for",
                "goals_against",
                "wins",
                "draws",
                "losses",
            ],
            "properties": {
                "matches_played": {"type": "integer", "minimum": 0},
                "goals_for": {"type": "integer", "minimum": 0},
                "goals_against": {"type": "integer", "minimum": 0},
                "wins": {"type": "integer", "minimum": 0},
                "draws": {"type": "integer", "minimum": 0},
                "losses": {"type": "integer", "minimum": 0},
                "recent_results": {
                    "type": "array",
                    "items": {"type": "string", "enum": ["W", "D", "L"]},
                },
            },
        },
        "Team": {
            "type": "object",
            "additionalProperties": False,
            "required": [
                "team_id",
                "name",
                "fifa_code",
                "country",
                "confederation",
                "fifa_rank",
                "elo_rating",
                "stats",
            ],
            "properties": {
                "team_id": {"type": "string", "minLength": 1},
                "name": {"type": "string", "minLength": 1},
                "fifa_code": {"type": "string", "minLength": 2, "maxLength": 4},
                "country": {"type": "string", "minLength": 1},
                "confederation": {"$ref": "#/$defs/Confederation"},
                "fifa_rank": {"type": "integer", "minimum": 1},
                "elo_rating": {"type": "number", "exclusiveMinimum": 0},
                "stats": {"$ref": "#/$defs/TeamStats"},
                "is_host": {"type": "boolean", "default": False},
            },
        },
        "Player": {
            "type": "object",
            "additionalProperties": False,
            "required": ["player_id", "name", "team_id", "position", "age"],
            "properties": {
                "player_id": {"type": "string", "minLength": 1},
                "name": {"type": "string", "minLength": 1},
                "team_id": {"type": "string", "minLength": 1},
                "position": {"$ref": "#/$defs/PlayerPosition"},
                "age": {"type": "integer", "minimum": 1},
                "club": {"type": ["string", "null"]},
                "caps": {"type": "integer", "minimum": 0, "default": 0},
                "goals": {"type": "integer", "minimum": 0, "default": 0},
                "expected_goals_per90": {"type": ["number", "null"], "minimum": 0},
            },
        },
        "Match": {
            "type": "object",
            "additionalProperties": False,
            "required": [
                "match_id",
                "tournament",
                "stage",
                "home_team",
                "away_team",
                "kickoff_utc",
                "venue",
                "city",
                "country",
            ],
            "properties": {
                "match_id": {"type": "string", "minLength": 1},
                "tournament": {"type": "string", "minLength": 1},
                "stage": {"$ref": "#/$defs/MatchStage"},
                "home_team": {"$ref": "#/$defs/Team"},
                "away_team": {"$ref": "#/$defs/Team"},
                "kickoff_utc": {"type": "string", "format": "date-time"},
                "venue": {"type": "string", "minLength": 1},
                "city": {"type": "string", "minLength": 1},
                "country": {"type": "string", "minLength": 1},
                "status": {"$ref": "#/$defs/MatchStatus"},
                "home_score": {"type": ["integer", "null"], "minimum": 0},
                "away_score": {"type": ["integer", "null"], "minimum": 0},
            },
        },
        "HeadToHead": {
            "type": "object",
            "additionalProperties": False,
            "required": [
                "home_team_id",
                "away_team_id",
                "matches_played",
                "home_wins",
                "draws",
                "away_wins",
                "home_goals",
                "away_goals",
            ],
            "properties": {
                "home_team_id": {"type": "string", "minLength": 1},
                "away_team_id": {"type": "string", "minLength": 1},
                "matches_played": {"type": "integer", "minimum": 0},
                "home_wins": {"type": "integer", "minimum": 0},
                "draws": {"type": "integer", "minimum": 0},
                "away_wins": {"type": "integer", "minimum": 0},
                "home_goals": {"type": "integer", "minimum": 0},
                "away_goals": {"type": "integer", "minimum": 0},
                "recent_scorelines": {"type": "array", "items": {"type": "string"}},
            },
        },
        "EuropeanOdds": {
            "type": "object",
            "additionalProperties": False,
            "required": ["home_win", "draw", "away_win"],
            "properties": {
                "home_win": {"type": "number", "exclusiveMinimum": 1},
                "draw": {"type": "number", "exclusiveMinimum": 1},
                "away_win": {"type": "number", "exclusiveMinimum": 1},
            },
        },
        "AsianHandicapOdds": {
            "type": "object",
            "additionalProperties": False,
            "required": ["home_handicap", "home_odds", "away_odds"],
            "properties": {
                "home_handicap": {"type": "number"},
                "home_odds": {"type": "number", "exclusiveMinimum": 1},
                "away_odds": {"type": "number", "exclusiveMinimum": 1},
            },
        },
        "OverUnderOdds": {
            "type": "object",
            "additionalProperties": False,
            "required": ["total_goals_line", "over_odds", "under_odds"],
            "properties": {
                "total_goals_line": {"type": "number", "exclusiveMinimum": 0},
                "over_odds": {"type": "number", "exclusiveMinimum": 1},
                "under_odds": {"type": "number", "exclusiveMinimum": 1},
            },
        },
        "OddsSnapshot": {
            "type": "object",
            "additionalProperties": False,
            "required": [
                "match_id",
                "bookmaker",
                "captured_at_utc",
                "european",
                "asian_handicap",
                "over_under",
            ],
            "properties": {
                "match_id": {"type": "string", "minLength": 1},
                "bookmaker": {"type": "string", "minLength": 1},
                "captured_at_utc": {"type": "string", "format": "date-time"},
                "european": {"$ref": "#/$defs/EuropeanOdds"},
                "asian_handicap": {"$ref": "#/$defs/AsianHandicapOdds"},
                "over_under": {"$ref": "#/$defs/OverUnderOdds"},
            },
        },
    },
}


def get_worldcup2026_schema() -> dict[str, Any]:
    """Return a defensive copy of the domain JSON Schema."""

    return deepcopy(WORLD_CUP_2026_SCHEMA)
