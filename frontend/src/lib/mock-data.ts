export type TeamSnapshot = {
  id: string;
  name: string;
  code: string;
  group: string;
  fifaRank: number;
  elo: number;
  form: string[];
};

export type MatchStatus = "today" | "upcoming" | "finished";

export type ScheduleMatch = {
  id: string;
  externalId?: string;
  source?: "mock" | "football-data" | "api-football" | "mixed";
  isRealData?: boolean;
  date: string;
  localTime: string;
  stage: string;
  venue: string;
  city: string;
  home: TeamSnapshot;
  away: TeamSnapshot;
  status: MatchStatus;
  tags: string[];
  prediction: {
    homeWin: number;
    draw: number;
    awayWin: number;
    confidence: number;
    recommendedLean: string;
  };
  odds: {
    home: number;
    draw: number;
    away: number;
    asianLine: string;
    totalLine: string;
    source?: "mock" | "the-odds-api" | "api-football" | "estimated";
  };
};

export type StrengthMetric = {
  metric: string;
  home: number;
  away: number;
};

export type OddsPoint = {
  time: string;
  home: number;
  draw: number;
  away: number;
};

export type AgentArticle = {
  versionA: string;
  versionB: string;
  versionC: string;
};

export type MatchDetail = ScheduleMatch & {
  headToHead: string[];
  injuries: string[];
  strengthRadar: StrengthMetric[];
  oddsTrend: OddsPoint[];
  agentArticle: AgentArticle;
  tacticalNotes: string[];
};

export type DashboardData = {
  tournament: {
    name: string;
    window: string;
    currentLabel: string;
    disclaimer: string;
    dataSource?: string;
    updatedAt?: string;
  };
  kpis: Array<{ label: string; value: string; caption: string }>;
  focusMatches: ScheduleMatch[];
  schedule: ScheduleMatch[];
};

const mexico: TeamSnapshot = {
  id: "mex",
  name: "墨西哥",
  code: "MEX",
  group: "A",
  fifaRank: 15,
  elo: 1785,
  form: ["W", "D", "W", "W", "L"]
};

const canada: TeamSnapshot = {
  id: "can",
  name: "加拿大",
  code: "CAN",
  group: "B",
  fifaRank: 31,
  elo: 1718,
  form: ["W", "W", "D", "L", "W"]
};

const usa: TeamSnapshot = {
  id: "usa",
  name: "美国",
  code: "USA",
  group: "D",
  fifaRank: 18,
  elo: 1766,
  form: ["D", "W", "W", "L", "W"]
};

const morocco: TeamSnapshot = {
  id: "mar",
  name: "摩洛哥",
  code: "MAR",
  group: "B",
  fifaRank: 12,
  elo: 1812,
  form: ["W", "W", "D", "W", "D"]
};

const ghana: TeamSnapshot = {
  id: "gha",
  name: "加纳",
  code: "GHA",
  group: "D",
  fifaRank: 58,
  elo: 1628,
  form: ["L", "D", "W", "L", "D"]
};

const denmark: TeamSnapshot = {
  id: "den",
  name: "丹麦",
  code: "DEN",
  group: "E",
  fifaRank: 19,
  elo: 1775,
  form: ["W", "D", "W", "D", "L"]
};

const argentina: TeamSnapshot = {
  id: "arg",
  name: "阿根廷",
  code: "ARG",
  group: "E",
  fifaRank: 2,
  elo: 1918,
  form: ["W", "W", "W", "D", "W"]
};

const japan: TeamSnapshot = {
  id: "jpn",
  name: "日本",
  code: "JPN",
  group: "F",
  fifaRank: 20,
  elo: 1760,
  form: ["W", "W", "L", "W", "D"]
};

const schedule: ScheduleMatch[] = [
  {
    id: "wc2026-opening-mexico",
    date: "2026-06-11",
    localTime: "13:00",
    stage: "小组赛 A 组",
    venue: "Estadio Azteca",
    city: "Mexico City",
    home: mexico,
    away: {
      id: "tbd-a2",
      name: "模拟对手队",
      code: "TBD",
      group: "A",
      fifaRank: 62,
      elo: 1605,
      form: ["D", "W", "L", "D", "W"]
    },
    status: "finished",
    tags: ["揭幕战", "东道主"],
    prediction: {
      homeWin: 0.775,
      draw: 0.138,
      awayWin: 0.087,
      confidence: 0.82,
      recommendedLean: "主胜方向占优，关注墨西哥 -0.75"
    },
    odds: {
      home: 1.95,
      draw: 3.35,
      away: 4.1,
      asianLine: "墨西哥 -0.75",
      totalLine: "2.5"
    }
  },
  {
    id: "wc2026-canada-morocco",
    date: "2026-06-12",
    localTime: "16:00",
    stage: "小组赛 B 组",
    venue: "BMO Field",
    city: "Toronto",
    home: canada,
    away: morocco,
    status: "today",
    tags: ["今日焦点", "高压反击"],
    prediction: {
      homeWin: 0.332,
      draw: 0.291,
      awayWin: 0.377,
      confidence: 0.61,
      recommendedLean: "摩洛哥不败，谨慎观察平局保护"
    },
    odds: {
      home: 2.72,
      draw: 3.05,
      away: 2.48,
      asianLine: "加拿大 +0.25",
      totalLine: "2.25"
    }
  },
  {
    id: "wc2026-usa-ghana",
    date: "2026-06-12",
    localTime: "20:00",
    stage: "小组赛 D 组",
    venue: "SoFi Stadium",
    city: "Los Angeles",
    home: usa,
    away: ghana,
    status: "today",
    tags: ["速度对抗", "主场热度"],
    prediction: {
      homeWin: 0.584,
      draw: 0.244,
      awayWin: 0.172,
      confidence: 0.72,
      recommendedLean: "美国胜率领先，但主队热度偏高"
    },
    odds: {
      home: 1.76,
      draw: 3.62,
      away: 4.85,
      asianLine: "美国 -0.5",
      totalLine: "2.75"
    }
  },
  {
    id: "wc2026-argentina-denmark",
    date: "2026-06-13",
    localTime: "18:00",
    stage: "小组赛 E 组",
    venue: "MetLife Stadium",
    city: "New York/New Jersey",
    home: argentina,
    away: denmark,
    status: "upcoming",
    tags: ["强强对话", "控球博弈"],
    prediction: {
      homeWin: 0.526,
      draw: 0.267,
      awayWin: 0.207,
      confidence: 0.68,
      recommendedLean: "阿根廷小优，防平优先"
    },
    odds: {
      home: 1.88,
      draw: 3.38,
      away: 4.32,
      asianLine: "阿根廷 -0.5",
      totalLine: "2.25"
    }
  },
  {
    id: "wc2026-japan-mexico",
    date: "2026-06-15",
    localTime: "15:00",
    stage: "小组赛 F 组",
    venue: "AT&T Stadium",
    city: "Dallas",
    home: japan,
    away: mexico,
    status: "upcoming",
    tags: ["技术流", "转换速度"],
    prediction: {
      homeWin: 0.361,
      draw: 0.285,
      awayWin: 0.354,
      confidence: 0.54,
      recommendedLean: "均势格局，盘口价值等临场"
    },
    odds: {
      home: 2.62,
      draw: 3.18,
      away: 2.7,
      asianLine: "日本 0",
      totalLine: "2.25"
    }
  }
];

const matchDetails: Record<string, MatchDetail> = {
  "wc2026-canada-morocco": {
    ...schedule[1],
    headToHead: ["近 5 场强强对话中，加拿大压迫效率提升明显。", "摩洛哥面对高位逼抢时，边路推进质量更稳定。"],
    injuries: ["加拿大左后卫出战成疑，边路回追速度可能受影响。", "摩洛哥主力后腰轻伤恢复，预计可进入名单。"],
    strengthRadar: [
      { metric: "进攻", home: 74, away: 78 },
      { metric: "防守", home: 70, away: 83 },
      { metric: "战意", home: 88, away: 82 },
      { metric: "声望", home: 66, away: 79 },
      { metric: "板凳", home: 68, away: 76 }
    ],
    oddsTrend: [
      { time: "开盘", home: 2.58, draw: 3.1, away: 2.62 },
      { time: "T-48h", home: 2.66, draw: 3.08, away: 2.54 },
      { time: "T-24h", home: 2.7, draw: 3.05, away: 2.5 },
      { time: "即时", home: 2.72, draw: 3.05, away: 2.48 }
    ],
    agentArticle: {
      versionA:
        "从硬实力看，加拿大的主场与冲击力能抬高比赛下限，但摩洛哥在防守组织、二点保护和边路推进上更成熟。模型给出加拿大胜率 33.2%、平局 29.1%、摩洛哥胜率 37.7%，差距不大，说明这不是单边碾压局。盘口从均势附近逐步向摩洛哥方向倾斜，欧赔客胜压低而主胜抬升，盘口推断市场对摩洛哥防反效率更认可。战术层面，加拿大需要用前 20 分钟的高压抢节奏，一旦无法早早制造领先，摩洛哥的低位出球和边路反击会逐渐放大。资金面看，东道主叙事容易给加拿大带来热度，但即时盘没有明显继续压低主胜，说明机构更愿意把主队热度留在表层。综合建议倾向摩洛哥不败，风险点在于加拿大主场开局强度和定位球。",
      versionB:
        "这场别只看主场光环。加拿大看起来热，真正稳的可能是摩洛哥不败。模型只给加拿大 33.2% 胜率，摩洛哥反而到 37.7%，而且客胜赔率一路被压低。关键点一句话：加拿大要靠冲击打穿前 20 分钟，拖久了摩洛哥的防守和反击更占便宜。方向：摩洛哥不败，保守可带平局保护。风险提醒：主队开局如果压迫特别猛，先别急着追。",
      versionC:
        "当前盘口的诱导方向在加拿大主场热度。东道主身份、现场氛围和开局冲击力都容易吸引主队资金，但赔率走势并没有强力配合主胜，反而客胜端持续收窄。盘口推断机构对摩洛哥不败具备防范。风险在于摩洛哥方向逐渐变热后，临场若客胜继续降赔但亚盘不升，可能出现客队过热。建议轻仓或等待临场确认，观察加拿大首发边路速度点和摩洛哥后腰是否首发。"
    },
    tacticalNotes: ["加拿大压迫强度高，但身后空间管理一般。", "摩洛哥边路推进与中后场保护更均衡。"]
  },
  "wc2026-usa-ghana": {
    ...schedule[2],
    headToHead: ["美国整体 Elo 优势明显。", "加纳反击速度仍然具备制造冷门的条件。"],
    injuries: ["美国中场轮换球员肌肉疲劳，预计影响有限。", "加纳一名主力中卫停赛，禁区保护下滑。"],
    strengthRadar: [
      { metric: "进攻", home: 81, away: 70 },
      { metric: "防守", home: 76, away: 64 },
      { metric: "战意", home: 90, away: 82 },
      { metric: "声望", home: 78, away: 69 },
      { metric: "板凳", home: 80, away: 63 }
    ],
    oddsTrend: [
      { time: "开盘", home: 1.86, draw: 3.5, away: 4.45 },
      { time: "T-48h", home: 1.82, draw: 3.55, away: 4.62 },
      { time: "T-24h", home: 1.78, draw: 3.6, away: 4.78 },
      { time: "即时", home: 1.76, draw: 3.62, away: 4.85 }
    ],
    agentArticle: {
      versionA:
        "美国在主场环境、跑动覆盖和阵容深度上占据明显优势，模型给出主胜 58.4%、平局 24.4%、客胜 17.2%。赔率端主胜从 1.86 降至 1.76，亚盘维持美国 -0.5，说明市场主队资金持续进入。战术上，美国会用高位逼抢限制加纳第一脚出球，争取把比赛压在前场；加纳的机会主要来自反击第一点和肋部直塞。盘口推断主胜方向已经不便宜，虽然模型仍支持美国胜出，但资金热度偏集中，需要警惕赢球不穿或临场降水过深。推荐方向为美国胜，但不建议追高，大小球更适合等待首发确认。",
      versionB:
        "美国这场优势是真的，但热度也是真的高。模型主胜 58.4%，赔率一路压到 1.76，说明市场已经在抢主队。看点很简单：美国能不能前 30 分钟把节奏压住。方向：美国胜优先，但不追深盘。风险提醒：加纳反击速度快，一旦美国久攻不下，后面会很难受。",
      versionC:
        "诱导方向集中在美国主胜。主场、排名、赔率下调都在强化主队叙事，资金热度偏高。当前风险不是美国没有优势，而是优势已被赔率消化。若临场继续降主胜但亚盘不从 -0.5 升到更深位置，需警惕机构借热度降低赔付。建议等待首发和前场压迫配置确认，轻仓处理主胜方向。"
    },
    tacticalNotes: ["美国前场压迫可以制造高位夺回。", "加纳需要降低失误率并保护中卫身后。"]
  },
  "wc2026-opening-mexico": {
    ...schedule[0],
    headToHead: ["墨西哥具备主场与经验优势。", "模拟对手队近期不败率尚可，但防线抗压样本不足。"],
    injuries: ["墨西哥主力边锋出战成疑。", "模拟对手队后腰停赛。"],
    strengthRadar: [
      { metric: "进攻", home: 82, away: 61 },
      { metric: "防守", home: 78, away: 58 },
      { metric: "战意", home: 94, away: 76 },
      { metric: "声望", home: 86, away: 45 },
      { metric: "板凳", home: 80, away: 52 }
    ],
    oddsTrend: [
      { time: "开盘", home: 2.05, draw: 3.28, away: 3.9 },
      { time: "T-48h", home: 2.0, draw: 3.3, away: 4.0 },
      { time: "T-24h", home: 1.97, draw: 3.33, away: 4.05 },
      { time: "即时", home: 1.95, draw: 3.35, away: 4.1 }
    ],
    agentArticle: {
      versionA:
        "墨西哥在东道主环境、整体压迫和比赛经验上优势明显。模型给出主胜 77.5%，预期进球 2.57 比 0.62，和主胜 1.95 的市场赔率存在明显偏差。战术层面，墨西哥会通过边路推进和高位压迫持续压缩对手出球空间；对手若后腰停赛，中路保护会更吃紧。盘口从主胜 2.05 降至 1.95，亚盘主让 -0.75，说明资金逐步偏向主队。推荐方向偏主胜与墨西哥 -0.75，但风险在揭幕战心理压力和早段久攻不下。",
      versionB:
        "揭幕战别被紧张感吓到，模型这次站得很明确：墨西哥主胜 77.5%。主场、排名、Elo、进攻效率全部占优，盘口也在往主队走。方向：主胜优先，进取看墨西哥 -0.75。风险提醒：揭幕战容易慢热，临场如果主队降水过快，别盲目追高。",
      versionC:
        "诱导方向在主队热度。东道主揭幕战天然吸金，主胜赔率下调会进一步强化大众信心。当前模型支持主队，但临场若主胜继续降、亚盘却无法升深，说明机构可能在控制赔付而非继续增强信心。建议控制仓位，观察墨西哥首发边锋状态和前 15 分钟压迫质量。"
    },
    tacticalNotes: ["墨西哥边路优势明显。", "对手中场保护能力是最大疑问。"]
  },
  "wc2026-argentina-denmark": {
    ...schedule[3],
    headToHead: ["阿根廷控球质量更高。", "丹麦定位球和中场对抗具备拉平比赛的能力。"],
    injuries: ["阿根廷暂无核心伤停。", "丹麦边翼卫轻伤，临场待定。"],
    strengthRadar: [
      { metric: "进攻", home: 88, away: 76 },
      { metric: "防守", home: 84, away: 79 },
      { metric: "战意", home: 86, away: 83 },
      { metric: "声望", home: 96, away: 78 },
      { metric: "板凳", home: 87, away: 75 }
    ],
    oddsTrend: [
      { time: "开盘", home: 1.92, draw: 3.32, away: 4.15 },
      { time: "T-48h", home: 1.9, draw: 3.35, away: 4.2 },
      { time: "T-24h", home: 1.89, draw: 3.36, away: 4.26 },
      { time: "即时", home: 1.88, draw: 3.38, away: 4.32 }
    ],
    agentArticle: {
      versionA:
        "阿根廷胜率 52.6%，优势来自控球稳定性、前场创造力和阵容厚度。但丹麦的防守站位、定位球和中场强度会让比赛进入低节奏拉锯。赔率端主胜小幅下调，盘口保持阿根廷 -0.5，市场认可热门但没有过度升盘。推荐方向阿根廷不败，进取看小胜，风险点在丹麦定位球和比赛节奏被拖慢。",
      versionB:
        "阿根廷是更强的一方，但这不是随便碾的局。模型主胜 52.6%，丹麦的中场和定位球会把比赛拖得很硬。方向：阿根廷不败，小胜思路。风险提醒：如果临场总进球继续降，小比分会更顺盘。",
      versionC:
        "诱导方向在阿根廷名气。主胜下调配合强队声望，容易吸引热门资金，但盘口没有明显升深，说明机构对丹麦受让仍有防范。建议关注临场大小球，如果总进球降至 2.0 附近，主胜穿透空间会降低。"
    },
    tacticalNotes: ["阿根廷控球占优。", "丹麦定位球是主要变量。"]
  },
  "wc2026-japan-mexico": {
    ...schedule[4],
    headToHead: ["两队模型评分接近。", "日本传控稳定，墨西哥身体对抗更直接。"],
    injuries: ["日本主力前腰轻微拉伤。", "墨西哥锋线轮换充足。"],
    strengthRadar: [
      { metric: "进攻", home: 79, away: 80 },
      { metric: "防守", home: 77, away: 76 },
      { metric: "战意", home: 84, away: 83 },
      { metric: "声望", home: 78, away: 84 },
      { metric: "板凳", home: 76, away: 79 }
    ],
    oddsTrend: [
      { time: "开盘", home: 2.58, draw: 3.2, away: 2.66 },
      { time: "T-48h", home: 2.6, draw: 3.18, away: 2.68 },
      { time: "T-24h", home: 2.62, draw: 3.17, away: 2.69 },
      { time: "即时", home: 2.62, draw: 3.18, away: 2.7 }
    ],
    agentArticle: {
      versionA:
        "这是一场接近五五开的技术流对抗。日本胜率 36.1%，墨西哥 35.4%，平局 28.5%，模型没有给出强方向。盘口维持日本 0 球，欧赔波动很小，说明市场同样缺乏明确分歧。推荐等待首发和临场水位，若日本前腰缺阵，进攻三区串联会受影响；若墨西哥轮换前锋首发，则反击冲击更值得关注。",
      versionB:
        "这场先别急着站队。模型给日本 36.1%，墨西哥 35.4%，几乎就是硬币局。方向：等临场，不追早盘。真要看，优先小比分和平局保护。风险提醒：首发名单出来前，价值不够清晰。",
      versionC:
        "当前没有明显诱导方向。赔率和亚盘都在均势区域，资金热度分散。若临场某一方突然降赔但盘口不跟，可能是制造方向感吸引资金。建议观望，等待首发和前 10 分钟节奏。"
    },
    tacticalNotes: ["日本控球稳定但终结依赖前腰串联。", "墨西哥转换速度和身体对抗更具威胁。"]
  }
};

export const dashboardData: DashboardData = {
  tournament: {
    name: "FIFA WORLD CUP 2026",
    window: "2026.06.11 - 2026.07.19",
    currentLabel: "GROUP STAGE · MATCHDAY 2",
    disclaimer: "Mock 数据原型。AI 预测仅供数据研究与球迷讨论，不构成投注建议。"
  },
  kpis: [
    { label: "覆盖球队", value: "48", caption: "扩军赛制建模" },
    { label: "赛程样本", value: "104", caption: "小组赛至决赛" },
    { label: "赔率市场", value: "3", caption: "欧指 / 亚指 / 大小球" },
    { label: "AI 文章", value: "3", caption: "专栏 / 短视频 / 风控" }
  ],
  focusMatches: schedule.filter((match) => match.status === "today"),
  schedule
};

export function getDashboardData() {
  return dashboardData;
}

export function getMatchDetail(id: string) {
  return matchDetails[id] ?? null;
}

export function getAllMatchIds() {
  return Object.keys(matchDetails);
}
