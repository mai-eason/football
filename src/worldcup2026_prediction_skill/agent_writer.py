"""AI preview writer for match analysis content.

The writer turns structured prediction data into three editorial versions:

* Version A: professional long-form analysis
* Version B: short-form social media copy
* Version C: betting-risk warning

It uses standard-library HTTP calls so the core Skill can run without provider
SDK dependencies. API keys and model names are read from environment variables.
"""

from __future__ import annotations

import json
import os
from collections.abc import Callable, Mapping, Sequence
from dataclasses import dataclass, fields, is_dataclass
from enum import Enum
from typing import Any
from urllib.error import HTTPError, URLError
from urllib.request import Request, urlopen

from .models import OddsSnapshot
from .prediction_engine import PredictionReport


PostJsonFn = Callable[[str, Mapping[str, str], Mapping[str, Any], float], Mapping[str, Any]]


class LLMProvider(str, Enum):
    OPENAI = "openai"
    ANTHROPIC = "anthropic"
    DEEPSEEK = "deepseek"


class AgentWriterError(RuntimeError):
    """Base error raised by the AI writer module."""


class MissingAPIKeyError(AgentWriterError):
    """Raised when the selected provider has no API key configured."""


class ProviderAPIError(AgentWriterError):
    """Raised when a provider returns an invalid response or HTTP error."""


@dataclass(frozen=True)
class InjuryReport:
    team_name: str
    player_name: str
    status: str
    impact: str
    notes: str = ""


@dataclass(frozen=True)
class MarketContext:
    handicap_trend: str = ""
    odds_movement: str = ""
    money_flow: str = ""
    public_heat: str = ""
    notes: str = ""


@dataclass(frozen=True)
class WriterConfig:
    provider: LLMProvider
    api_key: str | None = None
    model: str | None = None
    base_url: str | None = None
    temperature: float = 0.55
    max_tokens: int = 2600
    timeout_seconds: float = 60
    anthropic_version: str = "2023-06-01"

    @classmethod
    def from_env(cls, provider: LLMProvider | str | None = None) -> "WriterConfig":
        selected_provider = LLMProvider(
            (provider or os.getenv("AGENT_WRITER_PROVIDER") or LLMProvider.OPENAI.value).lower()
        )
        env_prefix = selected_provider.value.upper()
        return cls(
            provider=selected_provider,
            api_key=os.getenv(f"{env_prefix}_API_KEY"),
            model=os.getenv(f"{env_prefix}_MODEL") or _default_model(selected_provider),
            base_url=os.getenv(f"{env_prefix}_BASE_URL") or _default_base_url(selected_provider),
            temperature=float(os.getenv("AGENT_WRITER_TEMPERATURE", "0.55")),
            max_tokens=int(os.getenv("AGENT_WRITER_MAX_TOKENS", "2600")),
            timeout_seconds=float(os.getenv("AGENT_WRITER_TIMEOUT_SECONDS", "60")),
            anthropic_version=os.getenv("ANTHROPIC_VERSION", "2023-06-01"),
        )


@dataclass(frozen=True)
class GeneratedPreview:
    provider: LLMProvider
    model: str
    version_a: str
    version_b: str
    version_c: str
    raw_text: str

    def to_dict(self) -> dict[str, Any]:
        return {
            "provider": self.provider.value,
            "model": self.model,
            "version_a": self.version_a,
            "version_b": self.version_b,
            "version_c": self.version_c,
            "raw_text": self.raw_text,
        }


class AgentWriter:
    """Generate match preview content from a prediction report."""

    def __init__(self, config: WriterConfig, post_json: PostJsonFn | None = None) -> None:
        self.config = config
        self._post_json = post_json or _post_json

    def build_prompt(
        self,
        report: PredictionReport,
        *,
        odds: OddsSnapshot | None = None,
        injuries: Sequence[InjuryReport | Mapping[str, Any] | str] = (),
        market_context: MarketContext | Mapping[str, Any] | str | None = None,
        language: str = "zh-CN",
    ) -> tuple[str, str]:
        context = build_writer_context(
            report,
            odds=odds,
            injuries=injuries,
            market_context=market_context,
        )
        return _SYSTEM_PROMPT, _build_user_prompt(context=context, language=language)

    def generate_match_preview(
        self,
        report: PredictionReport,
        *,
        odds: OddsSnapshot | None = None,
        injuries: Sequence[InjuryReport | Mapping[str, Any] | str] = (),
        market_context: MarketContext | Mapping[str, Any] | str | None = None,
        language: str = "zh-CN",
    ) -> GeneratedPreview:
        system_prompt, user_prompt = self.build_prompt(
            report,
            odds=odds,
            injuries=injuries,
            market_context=market_context,
            language=language,
        )
        api_key = self.config.api_key
        if not api_key:
            raise MissingAPIKeyError(
                f"{self.config.provider.value} API key is missing. "
                f"Set {_api_key_env_name(self.config.provider)} or pass WriterConfig(api_key=...)."
            )

        if self.config.provider in {LLMProvider.OPENAI, LLMProvider.DEEPSEEK}:
            raw_text = self._call_openai_compatible(system_prompt, user_prompt, api_key)
        elif self.config.provider == LLMProvider.ANTHROPIC:
            raw_text = self._call_anthropic(system_prompt, user_prompt, api_key)
        else:
            raise ProviderAPIError(f"Unsupported provider: {self.config.provider}")

        parsed = _parse_preview_json(raw_text)
        return GeneratedPreview(
            provider=self.config.provider,
            model=self._model,
            version_a=parsed["version_a"],
            version_b=parsed["version_b"],
            version_c=parsed["version_c"],
            raw_text=raw_text,
        )

    @property
    def _model(self) -> str:
        return self.config.model or _default_model(self.config.provider)

    @property
    def _base_url(self) -> str:
        return (self.config.base_url or _default_base_url(self.config.provider)).rstrip("/")

    def _call_openai_compatible(self, system_prompt: str, user_prompt: str, api_key: str) -> str:
        endpoint = f"{self._base_url}/chat/completions"
        payload: dict[str, Any] = {
            "model": self._model,
            "messages": [
                {"role": "system", "content": system_prompt},
                {"role": "user", "content": user_prompt},
            ],
            "temperature": self.config.temperature,
            "stream": False,
        }
        if self.config.provider == LLMProvider.OPENAI:
            payload["max_completion_tokens"] = self.config.max_tokens
        else:
            payload["max_tokens"] = self.config.max_tokens

        headers = {
            "Authorization": f"Bearer {api_key}",
            "Content-Type": "application/json",
        }
        response = self._post_json(endpoint, headers, payload, self.config.timeout_seconds)
        try:
            return str(response["choices"][0]["message"]["content"]).strip()
        except (KeyError, IndexError, TypeError) as exc:
            raise ProviderAPIError(f"Unexpected {self.config.provider.value} response shape: {response}") from exc

    def _call_anthropic(self, system_prompt: str, user_prompt: str, api_key: str) -> str:
        endpoint = f"{self._base_url}/v1/messages"
        payload = {
            "model": self._model,
            "system": system_prompt,
            "messages": [{"role": "user", "content": user_prompt}],
            "temperature": self.config.temperature,
            "max_tokens": self.config.max_tokens,
        }
        headers = {
            "x-api-key": api_key,
            "anthropic-version": self.config.anthropic_version,
            "Content-Type": "application/json",
        }
        response = self._post_json(endpoint, headers, payload, self.config.timeout_seconds)
        try:
            content_blocks = response["content"]
            return "\n".join(
                str(block.get("text", "")).strip()
                for block in content_blocks
                if isinstance(block, Mapping) and block.get("type") == "text"
            ).strip()
        except (KeyError, TypeError) as exc:
            raise ProviderAPIError(f"Unexpected anthropic response shape: {response}") from exc


def build_writer_context(
    report: PredictionReport,
    *,
    odds: OddsSnapshot | None = None,
    injuries: Sequence[InjuryReport | Mapping[str, Any] | str] = (),
    market_context: MarketContext | Mapping[str, Any] | str | None = None,
) -> dict[str, Any]:
    match = report.match
    probabilities = report.outcome_probabilities
    fair_odds = probabilities.fair_odds()

    context: dict[str, Any] = {
        "match": {
            "match_id": match.match_id,
            "tournament": match.tournament,
            "stage": match.stage.value,
            "kickoff_utc": match.kickoff_utc.isoformat(),
            "venue": match.venue,
            "city": match.city,
            "home_team": _team_summary(match.home_team),
            "away_team": _team_summary(match.away_team),
        },
        "model_prediction": {
            "expected_goals": {
                "home": report.expected_goals.home,
                "away": report.expected_goals.away,
            },
            "outcome_probabilities": {
                "home_win": round(probabilities.home_win, 4),
                "draw": round(probabilities.draw, 4),
                "away_win": round(probabilities.away_win, 4),
            },
            "fair_odds": fair_odds,
            "top_scorelines": [scoreline.to_dict() for scoreline in report.top_scorelines],
            "value_bets": [value_bet.to_dict() for value_bet in report.value_bets],
            "model_notes": list(report.model_notes),
        },
        "odds": odds.to_dict() if odds else None,
        "injuries": [_normalize_note_or_object(item) for item in injuries],
        "market_context": _normalize_note_or_object(market_context) if market_context else None,
    }
    return context


def _team_summary(team: Any) -> dict[str, Any]:
    return {
        "team_id": team.team_id,
        "name": team.name,
        "fifa_code": team.fifa_code,
        "country": team.country,
        "confederation": team.confederation.value,
        "fifa_rank": team.fifa_rank,
        "elo_rating": team.elo_rating,
        "is_host": team.is_host,
        "matches_played": team.stats.matches_played,
        "goals_for_per_match": round(team.stats.goals_for_per_match, 3),
        "goals_against_per_match": round(team.stats.goals_against_per_match, 3),
        "win_rate": round(team.stats.win_rate, 4),
        "recent_win_rate": round(team.stats.recent_win_rate, 4),
        "recent_results": list(team.stats.recent_results),
    }


def _normalize_note_or_object(item: Any) -> Any:
    if isinstance(item, str):
        return {"note": item}
    return _normalize_context_item(item)


def _normalize_context_item(item: Any) -> Any:
    if item is None:
        return None
    if isinstance(item, str):
        return item
    if isinstance(item, Mapping):
        return {str(key): _normalize_context_item(value) for key, value in item.items()}
    if is_dataclass(item):
        return {field.name: _normalize_context_item(getattr(item, field.name)) for field in fields(item)}
    if isinstance(item, Enum):
        return item.value
    if isinstance(item, Sequence) and not isinstance(item, (str, bytes, bytearray)):
        return [_normalize_context_item(value) for value in item]
    return item


def _build_user_prompt(context: Mapping[str, Any], language: str) -> str:
    payload = json.dumps(context, ensure_ascii=False, indent=2)
    return f"""
请基于下方结构化预测数据，生成三种赛事前瞻内容。输出语言: {language}。

硬性要求:
- 只使用输入数据，不要编造真实伤停、内幕资金或未给出的新闻。
- 可以做专业推断，但必须标注为“模型推断”或“盘口推断”。
- 避免承诺收益，不要使用“稳赚”“必红”等表达。
- 直接输出合法 JSON，不要使用 Markdown 代码块。
- JSON 顶层必须只有以下三个字符串字段: version_a, version_b, version_c。

版本 A（专业深度分析）:
- 适合网站专栏，约 600-900 中文字。
- 必须包含: 战术克制、节奏与阵型推演、欧指/亚指/大小球盘口走向、资金面解析、模型概率与盘口偏差、推荐方向与风险点。

版本 B（自媒体爆款文案）:
- 适合抖音/小红书，约 180-280 中文字。
- 前 3 秒必须有黄金钩子 Hook。
- 情绪价值高，但不要夸大确定性。
- 直接给出推荐方向，并保留一句风险提醒。

版本 C（投注风险提示）:
- 面向投注辅助，约 250-400 中文字。
- 必须指出当前盘口的“诱导方向”、资金热度、可能的反向风险、临场观察触发条件。
- 使用轻仓/观望/等待临场确认等风控表达。

结构化预测数据:
{payload}
""".strip()


_SYSTEM_PROMPT = """
你是一名前国家队教练兼资深足彩精算师。你既懂战术对位、阵型压制、体能节奏，也懂欧指、亚指、大小球、隐含概率、资金热度与盘口诱导。

你的写作原则:
1. 用专业但可读的中文表达，把模型数据翻译成用户能理解的比赛判断。
2. 明确区分“数据事实”和“模型/盘口推断”。
3. 对投注相关内容保持克制，只做研究辅助，不承诺收益。
4. 输出内容要能直接进入网站专栏、自媒体脚本或风险提示卡片。
""".strip()


def _parse_preview_json(raw_text: str) -> dict[str, str]:
    cleaned = raw_text.strip()
    if cleaned.startswith("```"):
        cleaned = cleaned.strip("`").strip()
        if cleaned.startswith("json"):
            cleaned = cleaned[4:].strip()

    start = cleaned.find("{")
    end = cleaned.rfind("}")
    if start == -1 or end == -1 or end <= start:
        raise ProviderAPIError(f"Provider did not return JSON content: {raw_text[:300]}")

    try:
        parsed = json.loads(cleaned[start : end + 1])
    except json.JSONDecodeError as exc:
        raise ProviderAPIError(f"Provider returned invalid JSON: {raw_text[:300]}") from exc

    required = ("version_a", "version_b", "version_c")
    missing = [key for key in required if key not in parsed or not str(parsed[key]).strip()]
    if missing:
        raise ProviderAPIError(f"Provider JSON is missing required fields: {missing}")
    return {key: str(parsed[key]).strip() for key in required}


def _post_json(
    url: str,
    headers: Mapping[str, str],
    payload: Mapping[str, Any],
    timeout_seconds: float,
) -> Mapping[str, Any]:
    encoded = json.dumps(payload, ensure_ascii=False).encode("utf-8")
    request = Request(url=url, data=encoded, headers=dict(headers), method="POST")
    try:
        with urlopen(request, timeout=timeout_seconds) as response:
            body = response.read().decode("utf-8")
    except HTTPError as exc:
        body = exc.read().decode("utf-8", errors="replace")
        raise ProviderAPIError(f"HTTP {exc.code} from {url}: {body}") from exc
    except URLError as exc:
        raise ProviderAPIError(f"Network error calling {url}: {exc.reason}") from exc

    try:
        decoded = json.loads(body)
    except json.JSONDecodeError as exc:
        raise ProviderAPIError(f"Provider returned non-JSON HTTP body: {body[:300]}") from exc
    if not isinstance(decoded, Mapping):
        raise ProviderAPIError(f"Provider returned non-object JSON body: {body[:300]}")
    return decoded


def _api_key_env_name(provider: LLMProvider) -> str:
    return f"{provider.value.upper()}_API_KEY"


def _default_base_url(provider: LLMProvider) -> str:
    if provider == LLMProvider.OPENAI:
        return "https://api.openai.com/v1"
    if provider == LLMProvider.ANTHROPIC:
        return "https://api.anthropic.com"
    if provider == LLMProvider.DEEPSEEK:
        return "https://api.deepseek.com"
    raise ProviderAPIError(f"Unsupported provider: {provider}")


def _default_model(provider: LLMProvider) -> str:
    if provider == LLMProvider.OPENAI:
        return "gpt-5.5"
    if provider == LLMProvider.ANTHROPIC:
        return "claude-sonnet-4-5"
    if provider == LLMProvider.DEEPSEEK:
        return "deepseek-v4-pro"
    raise ProviderAPIError(f"Unsupported provider: {provider}")
