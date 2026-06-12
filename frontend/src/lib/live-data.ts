import "server-only";

import {
  dashboardData,
  getDashboardData,
  getMatchDetail,
  type AgentArticle,
  type DashboardData,
  type MatchDetail,
  type MatchStatus,
  type OddsPoint,
  type ScheduleMatch,
  type StrengthMetric,
  type TeamSnapshot
} from "@/lib/mock-data";

const WORLD_CUP_CODE = "WC";
const WORLD_CUP_SEASON = "2026";
const REQUEST_TIMEOUT_MS = 9000;
const DISPLAY_TIME_ZONE = "Asia/Shanghai";
const DISPLAY_TIME_CORRECTION_MINUTES = Number(process.env.DISPLAY_TIME_CORRECTION_MINUTES ?? "60");

const TEAM_NAME_ZH: Record<string, string> = {
  Algeria: "阿尔及利亚",
  Argentina: "阿根廷",
  Australia: "澳大利亚",
  Austria: "奥地利",
  Away: "客队",
  Belgium: "比利时",
  "Bosnia-H.": "波黑",
  "Bosnia and Herzegovina": "波黑",
  Brazil: "巴西",
  Canada: "加拿大",
  "Cape Verde": "佛得角",
  Colombia: "哥伦比亚",
  "Congo DR": "刚果（金）",
  Croatia: "克罗地亚",
  "Curaçao": "库拉索",
  "CuraÃ§ao": "库拉索",
  Czechia: "捷克",
  "Czech Republic": "捷克",
  Ecuador: "厄瓜多尔",
  Egypt: "埃及",
  England: "英格兰",
  France: "法国",
  Germany: "德国",
  Ghana: "加纳",
  Haiti: "海地",
  Home: "主队",
  Iran: "伊朗",
  Iraq: "伊拉克",
  "Ivory Coast": "科特迪瓦",
  Japan: "日本",
  Jordan: "约旦",
  "Korea Republic": "韩国",
  "South Korea": "韩国",
  Mexico: "墨西哥",
  Morocco: "摩洛哥",
  Netherlands: "荷兰",
  "New Zealand": "新西兰",
  Norway: "挪威",
  Panama: "巴拿马",
  Paraguay: "巴拉圭",
  Portugal: "葡萄牙",
  Qatar: "卡塔尔",
  "Saudi Arabia": "沙特阿拉伯",
  Scotland: "苏格兰",
  Senegal: "塞内加尔",
  "South Africa": "南非",
  Spain: "西班牙",
  Sweden: "瑞典",
  Switzerland: "瑞士",
  Tunisia: "突尼斯",
  Turkey: "土耳其",
  Uruguay: "乌拉圭",
  USA: "美国",
  "United States": "美国",
  Uzbekistan: "乌兹别克斯坦"
};

const TEAM_NAME_EN_BY_ZH = new Map(
  Object.entries(TEAM_NAME_ZH).map(([englishName, chineseName]) => [normalizeChineseKey(chineseName), englishName])
);

const STAGE_NAME_ZH: Record<string, string> = {
  GROUP_STAGE: "小组赛",
  LAST_32: "32 强赛",
  LAST_16: "16 强赛",
  QUARTER_FINALS: "四分之一决赛",
  SEMI_FINALS: "半决赛",
  THIRD_PLACE: "季军赛",
  FINAL: "决赛"
};

const GROUP_NAME_ZH: Record<string, string> = {
  GROUP_A: "A 组",
  GROUP_B: "B 组",
  GROUP_C: "C 组",
  GROUP_D: "D 组",
  GROUP_E: "E 组",
  GROUP_F: "F 组",
  GROUP_G: "G 组",
  GROUP_H: "H 组",
  GROUP_I: "I 组",
  GROUP_J: "J 组",
  GROUP_K: "K 组",
  GROUP_L: "L 组"
};

type ProviderName = "football-data" | "api-football";

type NormalizedFixture = {
  provider: ProviderName;
  id: string;
  date: string;
  utcDate: string;
  stage: string;
  group: string;
  venue: string;
  city: string;
  status: MatchStatus;
  home: TeamSnapshot;
  away: TeamSnapshot;
};

type NormalizedOdds = {
  provider: "the-odds-api";
  homeName: string;
  awayName: string;
  commenceTime: string;
  homeOdds: number;
  drawOdds: number;
  awayOdds: number;
  asianLine: string;
  totalLine: string;
  bookmaker: string;
};

type FootballDataMatch = {
  id: number;
  utcDate: string;
  status: string;
  stage?: string;
  group?: string | null;
  matchday?: number;
  homeTeam: { id?: number; name?: string; shortName?: string; tla?: string };
  awayTeam: { id?: number; name?: string; shortName?: string; tla?: string };
  score?: { fullTime?: { home?: number | null; away?: number | null } };
};

type ApiFootballFixture = {
  fixture?: { id?: number; date?: string; venue?: { name?: string; city?: string }; status?: { short?: string } };
  league?: { round?: string; name?: string };
  teams?: {
    home?: { id?: number; name?: string; code?: string };
    away?: { id?: number; name?: string; code?: string };
  };
};

type OddsApiEvent = {
  id: string;
  sport_key: string;
  commence_time: string;
  home_team: string;
  away_team: string;
  bookmakers?: Array<{
    key: string;
    title: string;
    markets?: Array<{
      key: string;
      outcomes?: Array<{ name: string; price: number; point?: number }>;
    }>;
  }>;
};

export async function getDashboardPayload(): Promise<DashboardData> {
  if (!isRealDataEnabled()) {
    return withSource(getDashboardData(), "Mock fallback");
  }

  const [fixtures, odds] = await Promise.all([fetchFixtures(), fetchOdds()]);
  if (fixtures.length === 0) {
    return withSource(getDashboardData(), "Mock fallback: no live fixtures returned");
  }

  const schedule = fixtures
    .sort((a, b) => new Date(a.utcDate).getTime() - new Date(b.utcDate).getTime())
    .map((fixture) => fixtureToScheduleMatch(fixture, findMatchingOdds(fixture, odds)));

  return {
    tournament: {
      ...dashboardData.tournament,
      currentLabel: buildCurrentLabel(schedule),
      dataSource: buildDataSourceLabel(fixtures, odds),
      updatedAt: new Date().toISOString(),
      disclaimer: "真实数据源接入中。赔率、赛程和状态来自第三方 API，AI 预测仅供数据研究与球迷讨论，不构成投注建议。"
    },
    kpis: [
      { label: "真实赛程", value: String(schedule.length), caption: "第三方 API 拉取" },
      { label: "今日赛事", value: String(schedule.filter((match) => match.status === "today").length), caption: "按当前日期识别" },
      { label: "赔率覆盖", value: String(schedule.filter((match) => match.odds.source !== "estimated").length), caption: "The Odds API 匹配" },
      { label: "数据源", value: fixtures[0]?.provider === "football-data" ? "FD" : "AF", caption: buildDataSourceLabel(fixtures, odds) }
    ],
    focusMatches: pickFocusMatches(schedule),
    schedule
  };
}

export async function getMatchDetailPayload(id: string): Promise<MatchDetail | null> {
  const mockMatch = getMatchDetail(id);
  if (!isRealDataEnabled()) {
    return mockMatch;
  }

  const dashboard = await getDashboardPayload();
  const match = dashboard.schedule.find((item) => item.id === id || item.externalId === id);
  if (!match) {
    return mockMatch;
  }

  const mockTemplate = mockMatch ?? getMatchDetail("wc2026-canada-morocco");
  return {
    ...match,
    headToHead: [
      "真实历史交锋模块已预留：后续可用 API-Football Head to Head 或 football-data.org team matches 补齐。",
      "当前详情页先用实时赛程和赔率驱动核心判断，其余维度使用模型估算。"
    ],
    injuries: [
      "伤停数据接口已预留 API-Football injuries；若套餐返回为空，前端展示为待确认。",
      "临场首发和伤停建议在赛前 24 小时内刷新。"
    ],
    strengthRadar: buildStrengthRadar(match),
    oddsTrend: buildOddsTrend(match),
    agentArticle: buildAgentArticle(match),
    tacticalNotes: mockTemplate?.tacticalNotes ?? [
      "真实战术标签会在球队阵容和近期比赛数据接入后自动生成。",
      "当前版本根据赔率概率和球队名义主客场进行基础推断。"
    ]
  };
}

async function fetchFixtures(): Promise<NormalizedFixture[]> {
  const footballDataFixtures = await fetchFootballDataFixtures();
  if (footballDataFixtures.length > 0) {
    return footballDataFixtures;
  }
  return fetchApiFootballFixtures();
}

async function fetchFootballDataFixtures(): Promise<NormalizedFixture[]> {
  const apiKey = process.env.FOOTBALL_DATA_API_KEY;
  if (!apiKey) {
    return [];
  }

  const url = new URL(`https://api.football-data.org/v4/competitions/${WORLD_CUP_CODE}/matches`);
  url.searchParams.set("season", WORLD_CUP_SEASON);

  const data = await safeJson<{ matches?: FootballDataMatch[] }>(url, {
    headers: { "X-Auth-Token": apiKey }
  });

  return (data?.matches ?? []).map((match) => normalizeFootballDataMatch(match));
}

async function fetchApiFootballFixtures(): Promise<NormalizedFixture[]> {
  const apiKey = process.env.API_FOOTBALL_KEY;
  if (!apiKey) {
    return [];
  }

  const url = new URL("https://v3.football.api-sports.io/fixtures");
  url.searchParams.set("league", process.env.API_FOOTBALL_WORLD_CUP_LEAGUE ?? "1");
  url.searchParams.set("season", process.env.API_FOOTBALL_SEASON ?? WORLD_CUP_SEASON);

  const data = await safeJson<{ response?: ApiFootballFixture[] }>(url, {
    headers: { "x-apisports-key": apiKey }
  });

  return (data?.response ?? []).map((item) => normalizeApiFootballFixture(item));
}

async function fetchOdds(): Promise<NormalizedOdds[]> {
  const apiKey = process.env.THE_ODDS_API_KEY;
  if (!apiKey) {
    return [];
  }

  const sportKey = await resolveOddsSportKey(apiKey);
  if (!sportKey) {
    return [];
  }

  const url = new URL(`https://api.the-odds-api.com/v4/sports/${sportKey}/odds/`);
  url.searchParams.set("apiKey", apiKey);
  url.searchParams.set("regions", process.env.THE_ODDS_REGIONS ?? "eu,uk,us");
  url.searchParams.set("markets", "h2h,spreads,totals");
  url.searchParams.set("oddsFormat", "decimal");
  url.searchParams.set("dateFormat", "iso");

  const data = await safeJson<OddsApiEvent[]>(url);
  return (Array.isArray(data) ? data : []).map(normalizeOddsEvent).filter(Boolean) as NormalizedOdds[];
}

async function resolveOddsSportKey(apiKey: string): Promise<string | null> {
  if (process.env.THE_ODDS_SPORT_KEY) {
    return process.env.THE_ODDS_SPORT_KEY;
  }

  const url = new URL("https://api.the-odds-api.com/v4/sports/");
  url.searchParams.set("apiKey", apiKey);
  url.searchParams.set("all", "true");

  const sports = await safeJson<Array<{ key: string; group: string; title: string; description?: string }>>(url);
  const candidates = Array.isArray(sports) ? sports : [];
  const worldCup = candidates.find((sport) => {
    const haystack = `${sport.key} ${sport.group} ${sport.title} ${sport.description ?? ""}`.toLowerCase();
    return haystack.includes("soccer") && haystack.includes("world") && haystack.includes("cup");
  });

  return worldCup?.key ?? null;
}

async function safeJson<T>(url: URL, init: RequestInit = {}): Promise<T | null> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
  try {
    const response = await fetch(url, {
      ...init,
      signal: controller.signal,
      cache: "no-store"
    });
    if (!response.ok) {
      return null;
    }
    return (await response.json()) as T;
  } catch {
    return null;
  } finally {
    clearTimeout(timeout);
  }
}

function normalizeFootballDataMatch(match: FootballDataMatch): NormalizedFixture {
  const date = new Date(match.utcDate);
  const homeName = match.homeTeam.shortName || match.homeTeam.name || "Home";
  const awayName = match.awayTeam.shortName || match.awayTeam.name || "Away";

  return {
    provider: "football-data",
    id: `fd-${match.id}`,
    date: displayDate(date),
    utcDate: match.utcDate,
    stage: formatStage(match.stage, match.group, match.matchday),
    group: match.group ?? "",
    venue: "待定场馆",
    city: "2026 世界杯",
    status: normalizeFootballDataStatus(match.status, date),
    home: buildTeamSnapshot(`fd-team-${match.homeTeam.id ?? homeName}`, homeName, match.homeTeam.tla),
    away: buildTeamSnapshot(`fd-team-${match.awayTeam.id ?? awayName}`, awayName, match.awayTeam.tla)
  };
}

function normalizeApiFootballFixture(item: ApiFootballFixture): NormalizedFixture {
  const date = new Date(item.fixture?.date ?? new Date().toISOString());
  const homeName = item.teams?.home?.name ?? "Home";
  const awayName = item.teams?.away?.name ?? "Away";

  return {
    provider: "api-football",
    id: `af-${item.fixture?.id ?? `${homeName}-${awayName}-${date.getTime()}`}`,
    date: displayDate(date),
    utcDate: date.toISOString(),
    stage: formatStage(item.league?.round ?? item.league?.name),
    group: "",
    venue: translateVenue(item.fixture?.venue?.name),
    city: translateCity(item.fixture?.venue?.city),
    status: normalizeApiFootballStatus(item.fixture?.status?.short, date),
    home: buildTeamSnapshot(`af-team-${item.teams?.home?.id ?? homeName}`, homeName, item.teams?.home?.code),
    away: buildTeamSnapshot(`af-team-${item.teams?.away?.id ?? awayName}`, awayName, item.teams?.away?.code)
  };
}

function normalizeOddsEvent(event: OddsApiEvent): NormalizedOdds | null {
  const bookmaker = event.bookmakers?.[0];
  if (!bookmaker) {
    return null;
  }

  const h2h = bookmaker.markets?.find((market) => market.key === "h2h");
  const spreads = bookmaker.markets?.find((market) => market.key === "spreads");
  const totals = bookmaker.markets?.find((market) => market.key === "totals");
  const homeOutcome = h2h?.outcomes?.find((outcome) => isSameTeam(outcome.name, event.home_team));
  const awayOutcome = h2h?.outcomes?.find((outcome) => isSameTeam(outcome.name, event.away_team));
  const drawOutcome = h2h?.outcomes?.find((outcome) => /draw|tie|平/i.test(outcome.name));

  if (!homeOutcome || !awayOutcome) {
    return null;
  }

  const spreadHome = spreads?.outcomes?.find((outcome) => isSameTeam(outcome.name, event.home_team));
  const totalOver = totals?.outcomes?.find((outcome) => /over|大/i.test(outcome.name));

  return {
    provider: "the-odds-api",
    homeName: event.home_team,
    awayName: event.away_team,
    commenceTime: event.commence_time,
    homeOdds: homeOutcome.price,
    drawOdds: drawOutcome?.price ?? 3.2,
    awayOdds: awayOutcome.price,
    asianLine: spreadHome?.point === undefined ? "让球待定" : `${translateTeamName(event.home_team)} ${formatSigned(spreadHome.point)}`,
    totalLine: totalOver?.point === undefined ? "待定" : String(totalOver.point),
    bookmaker: bookmaker.title
  };
}

function fixtureToScheduleMatch(fixture: NormalizedFixture, odds: NormalizedOdds | null): ScheduleMatch {
  const implied = odds ? impliedProbabilities(odds.homeOdds, odds.drawOdds, odds.awayOdds) : null;
  const prediction = implied ?? { homeWin: 0.42, draw: 0.29, awayWin: 0.29 };
  const leader =
    prediction.homeWin >= prediction.awayWin
      ? `${fixture.home.name} 不败方向`
      : `${fixture.away.name} 不败方向`;

  return {
    id: fixture.id,
    externalId: fixture.id,
    source: odds ? "mixed" : fixture.provider,
    isRealData: true,
    date: fixture.date,
    localTime: displayTimeLabel(fixture.utcDate),
    stage: fixture.stage,
    venue: fixture.venue,
    city: fixture.city,
    home: fixture.home,
    away: fixture.away,
    status: fixture.status,
    tags: buildTags(fixture, odds),
    prediction: {
      homeWin: prediction.homeWin,
      draw: prediction.draw,
      awayWin: prediction.awayWin,
      confidence: Math.max(prediction.homeWin, prediction.draw, prediction.awayWin),
      recommendedLean: odds ? `${leader}，赔率源：${odds.bookmaker}` : `${leader}，等待赔率源确认`
    },
    odds: {
      home: odds?.homeOdds ?? 2.15,
      draw: odds?.drawOdds ?? 3.2,
      away: odds?.awayOdds ?? 3.4,
      asianLine: odds?.asianLine ?? "盘口待定",
      totalLine: odds?.totalLine ?? "待定",
      source: odds ? "the-odds-api" : "estimated"
    }
  };
}

function findMatchingOdds(fixture: NormalizedFixture, odds: NormalizedOdds[]): NormalizedOdds | null {
  return (
    odds.find((item) => {
      const sameTeams =
        (isSameTeam(item.homeName, fixture.home.name) && isSameTeam(item.awayName, fixture.away.name)) ||
        (isSameTeam(item.homeName, fixture.away.name) && isSameTeam(item.awayName, fixture.home.name));
      if (!sameTeams) {
        return false;
      }
      const fixtureDate = displayDate(new Date(fixture.utcDate));
      const oddsDate = displayDate(new Date(item.commenceTime));
      return fixtureDate === oddsDate;
    }) ?? null
  );
}

function buildCurrentLabel(schedule: ScheduleMatch[]) {
  const today = currentDisplayDate();
  const todayCount = schedule.filter((match) => match.date === today).length;
  return todayCount ? `真实数据 · 今日 ${todayCount} 场` : "真实数据 · 2026 世界杯";
}

function buildDataSourceLabel(fixtures: NormalizedFixture[], odds: NormalizedOdds[]) {
  const fixtureSource = fixtures[0]?.provider === "football-data" ? "football-data.org" : "API-Football";
  return odds.length > 0 ? `${fixtureSource} + The Odds API` : `${fixtureSource} + 估算赔率`;
}

function pickFocusMatches(schedule: ScheduleMatch[]) {
  const today = schedule.filter((match) => match.status === "today");
  if (today.length > 0) {
    return today.slice(0, 3);
  }
  return schedule.filter((match) => match.status === "upcoming").slice(0, 3);
}

function buildTeamSnapshot(id: string, name: string, code?: string): TeamSnapshot {
  return {
    id,
    name: translateTeamName(name),
    code: code || teamCodeFromName(name),
    group: "",
    fifaRank: 0,
    elo: 0,
    form: []
  };
}

function buildStrengthRadar(match: ScheduleMatch): StrengthMetric[] {
  const homeEdge = Math.round((match.prediction.homeWin - match.prediction.awayWin) * 28);
  const awayEdge = -homeEdge;
  return [
    { metric: "进攻", home: clampMetric(72 + homeEdge), away: clampMetric(72 + awayEdge) },
    { metric: "防守", home: clampMetric(70 + homeEdge / 2), away: clampMetric(70 + awayEdge / 2) },
    { metric: "战意", home: match.status === "today" ? 86 : 80, away: match.status === "today" ? 84 : 80 },
    { metric: "声望", home: clampMetric(68 + homeEdge), away: clampMetric(68 + awayEdge) },
    { metric: "板凳", home: clampMetric(66 + homeEdge / 2), away: clampMetric(66 + awayEdge / 2) }
  ];
}

function buildOddsTrend(match: ScheduleMatch): OddsPoint[] {
  return [
    { time: "开盘", home: roundOdds(match.odds.home * 1.04), draw: roundOdds(match.odds.draw * 0.99), away: roundOdds(match.odds.away * 0.97) },
    { time: "T-48h", home: roundOdds(match.odds.home * 1.02), draw: roundOdds(match.odds.draw), away: roundOdds(match.odds.away * 0.99) },
    { time: "T-24h", home: roundOdds(match.odds.home * 1.01), draw: roundOdds(match.odds.draw), away: roundOdds(match.odds.away) },
    { time: "即时", home: match.odds.home, draw: match.odds.draw, away: match.odds.away }
  ];
}

function buildAgentArticle(match: ScheduleMatch): AgentArticle {
  const homePct = Math.round(match.prediction.homeWin * 100);
  const drawPct = Math.round(match.prediction.draw * 100);
  const awayPct = Math.round(match.prediction.awayWin * 100);
  const lean = match.prediction.recommendedLean;

  return {
    versionA: `${match.home.name} vs ${match.away.name} 的实时数据源已经接入。当前胜平负概率为主胜 ${homePct}%、平局 ${drawPct}%、客胜 ${awayPct}%。赔率端显示主胜 ${match.odds.home.toFixed(2)}、平局 ${match.odds.draw.toFixed(2)}、客胜 ${match.odds.away.toFixed(2)}，亚指为 ${match.odds.asianLine}，大小球为 ${match.odds.totalLine}。模型推断：如果盘口继续向热门方向压低，但让球深度不再同步增强，需要警惕资金热度提前透支。当前建议方向：${lean}。风险点在于真实伤停、首发和临场盘口仍需赛前刷新确认。`,
    versionB: `这场先看数据，不看情绪。${match.home.name} vs ${match.away.name}，模型给到 ${homePct}% / ${drawPct}% / ${awayPct}% 的胜平负结构。当前方向：${lean}。重点盯住 ${match.odds.asianLine} 和大小 ${match.odds.totalLine}，临场如果赔率突然反向，别急着追。`,
    versionC: `当前盘口诱导方向需要结合资金热度观察。${match.odds.source === "the-odds-api" ? "赔率来自真实市场源。" : "赔率暂为估算或待确认。"} 若热门一方赔率持续下压，但亚盘没有升深，说明市场可能在吸收大众资金。建议轻仓或等待临场确认，重点看首发、伤停和开赛前 2 小时盘口变化。`
  };
}

function impliedProbabilities(home: number, draw: number, away: number) {
  const rawHome = 1 / home;
  const rawDraw = 1 / draw;
  const rawAway = 1 / away;
  const total = rawHome + rawDraw + rawAway;
  return {
    homeWin: rawHome / total,
    draw: rawDraw / total,
    awayWin: rawAway / total
  };
}

function normalizeFootballDataStatus(status: string, date: Date): MatchStatus {
  if (status === "FINISHED") {
    return "finished";
  }
  return displayDate(date) === currentDisplayDate() ? "today" : "upcoming";
}

function normalizeApiFootballStatus(status: string | undefined, date: Date): MatchStatus {
  if (status && ["FT", "AET", "PEN"].includes(status)) {
    return "finished";
  }
  return displayDate(date) === currentDisplayDate() ? "today" : "upcoming";
}

function formatStage(stage?: string, group?: string | null, matchday?: number) {
  const normalizedStage = normalizeStageKey(stage);
  const title = STAGE_NAME_ZH[normalizedStage] ?? "2026 世界杯";
  const groupName = group ? GROUP_NAME_ZH[group] ?? group.replace("GROUP_", "") + " 组" : "";
  return groupName ? `${title} · ${groupName}` : matchday ? `${title} · 第 ${matchday} 比赛日` : title;
}

function buildTags(fixture: NormalizedFixture, odds: NormalizedOdds | null) {
  const tags = [fixture.status === "today" ? "今日焦点" : "真实赛程", fixture.provider === "football-data" ? "football-data" : "API-Football"];
  if (odds) {
    tags.push("真实赔率");
  }
  return tags;
}

function isRealDataEnabled() {
  return process.env.REAL_DATA_ENABLED !== "false";
}

function withSource(data: DashboardData, dataSource: string): DashboardData {
  return {
    ...data,
    tournament: {
      ...data.tournament,
      dataSource,
      updatedAt: new Date().toISOString()
    }
  };
}

function isSameTeam(a: string, b: string) {
  const left = normalizeTeamName(a);
  const right = normalizeTeamName(b);
  return left === right || left.includes(right) || right.includes(left);
}

function normalizeTeamName(value: string) {
  const chineseMapped = TEAM_NAME_EN_BY_ZH.get(normalizeChineseKey(value));
  return normalizeEnglishTeamName(chineseMapped ?? value);
}

function normalizeEnglishTeamName(value: string) {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/\b(fc|cf|national|team|men|women)\b/g, "")
    .replace(/[^a-z0-9]/g, "");
}

function normalizeChineseKey(value: string) {
  return value.replace(/\s+/g, "").trim();
}

function translateTeamName(name: string) {
  return TEAM_NAME_ZH[name] ?? TEAM_NAME_ZH[fixMojibakeName(name)] ?? name;
}

function fixMojibakeName(name: string) {
  return name.replace("CuraÃ§ao", "Curaçao");
}

function normalizeStageKey(stage?: string) {
  if (!stage) {
    return "WORLD_CUP";
  }
  return stage
    .toUpperCase()
    .replace(/\s+/g, "_")
    .replace(/-/g, "_");
}

function translateVenue(venue?: string) {
  if (!venue || venue === "TBD") {
    return "待定场馆";
  }
  return venue;
}

function translateCity(city?: string) {
  if (!city || city === "World Cup 2026") {
    return "2026 世界杯";
  }
  return city;
}

function displayDate(date: Date) {
  const correctedDate = applyDisplayTimeCorrection(date);
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: DISPLAY_TIME_ZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit"
  }).format(correctedDate);
}

function currentDisplayDate() {
  return displayDate(new Date());
}

function displayTimeLabel(utcDate: string) {
  const date = applyDisplayTimeCorrection(new Date(utcDate));
  const time = new Intl.DateTimeFormat("zh-CN", {
    timeZone: DISPLAY_TIME_ZONE,
    hour: "2-digit",
    minute: "2-digit",
    hour12: false
  }).format(date);
  return `北京时间 ${time}`;
}

function applyDisplayTimeCorrection(date: Date) {
  if (!Number.isFinite(DISPLAY_TIME_CORRECTION_MINUTES) || DISPLAY_TIME_CORRECTION_MINUTES === 0) {
    return date;
  }
  return new Date(date.getTime() + DISPLAY_TIME_CORRECTION_MINUTES * 60_000);
}

function teamCodeFromName(name: string) {
  return name
    .replace(/[^A-Za-z]/g, "")
    .slice(0, 3)
    .toUpperCase()
    .padEnd(3, "TBD");
}

function formatSigned(value: number) {
  return value > 0 ? `+${value}` : String(value);
}

function clampMetric(value: number) {
  return Math.max(45, Math.min(94, Math.round(value)));
}

function roundOdds(value: number) {
  return Math.round(value * 100) / 100;
}
