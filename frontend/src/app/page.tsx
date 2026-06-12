import Link from "next/link";
import { Activity, ArrowRight, CalendarDays, ShieldAlert, Sparkles, TrendingUp } from "lucide-react";

import { WinProbabilityGauge } from "@/components/charts/win-probability-gauge";
import { ProbabilityBars } from "@/components/dashboard/probability-bars";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { getDashboardPayload } from "@/lib/live-data";
import { formatOdds, percent } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const data = await getDashboardPayload();
  const primaryFocus = data.focusMatches[0];

  return (
    <main className="min-h-screen px-4 py-4 sm:px-6 lg:px-8">
      <div className="mx-auto flex w-full max-w-7xl flex-col gap-6">
        <div className="rounded-lg border border-signal-rose/30 bg-signal-rose/10 px-4 py-3 text-sm text-white/82">
          <span className="font-semibold text-signal-rose">风险声明：</span>
          {data.tournament.disclaimer}
        </div>

        <header className="flex flex-col gap-4 rounded-lg border border-white/10 bg-black/18 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="flex items-center gap-2 text-sm font-semibold uppercase tracking-[0.24em] text-gold-400">
              <Sparkles className="h-4 w-4" />
              AI Engine
            </div>
            <h1 className="mt-2 text-2xl font-black text-white sm:text-3xl">2026 世界杯数据预测大盘</h1>
          </div>
          <div className="flex flex-wrap gap-2">
            <Badge tone="cyan">{data.tournament.currentLabel}</Badge>
            <Badge tone="gold">{data.tournament.window}</Badge>
          </div>
        </header>

        <section className="grid gap-4 lg:grid-cols-[1.15fr_0.85fr]">
          <div className="glass-panel rounded-lg p-5 sm:p-7">
            <div className="grid gap-8 lg:grid-cols-[0.98fr_1.02fr] lg:items-end">
              <div>
                <Badge tone="green">Mock API Ready</Badge>
                <p className="mt-5 text-sm font-semibold uppercase tracking-[0.32em] text-white/50">
                  {data.tournament.name}
                </p>
                <h2 className="mt-3 max-w-xl text-4xl font-black leading-tight text-white sm:text-6xl">
                  Matchday Insight Center
                </h2>
                <p className="mt-5 max-w-2xl text-base leading-8 text-white/66">
                  聚合赛程、球队强弱、赔率走势、AI 概率和 Agent 文案输出，为专业数据大盘提供首版前端原型。
                </p>
                <div className="mt-6 flex flex-col gap-3 sm:flex-row">
                  <Button asChild>
                    <Link href={`/matches/${primaryFocus.id}`}>
                      查看今日焦点
                      <ArrowRight className="h-4 w-4" />
                    </Link>
                  </Button>
                  <Button asChild variant="outline">
                    <a href="#schedule">浏览赛程</a>
                  </Button>
                </div>
              </div>

              <div className="relative min-h-[280px] rounded-lg border border-white/12 bg-pitch-grid bg-[length:34px_34px] p-4">
                <div className="absolute inset-x-10 top-1/2 h-px bg-white/18" />
                <div className="absolute left-1/2 top-1/2 h-28 w-28 -translate-x-1/2 -translate-y-1/2 rounded-full border border-white/18" />
                <div className="relative grid h-full min-h-[250px] place-items-center">
                  <div className="rounded-lg border border-signal-cyan/30 bg-pitch-950/80 p-5 text-center shadow-glow">
                    <div className="text-xs font-semibold uppercase tracking-[0.26em] text-signal-cyan">
                      Today Focus
                    </div>
                    <div className="mt-4 grid grid-cols-[1fr_auto_1fr] items-center gap-3">
                      <TeamToken code={primaryFocus.home.code} name={primaryFocus.home.name} />
                      <div className="rounded-full border border-white/16 px-3 py-1 text-sm font-black text-white">VS</div>
                      <TeamToken code={primaryFocus.away.code} name={primaryFocus.away.name} />
                    </div>
                    <div className="mt-4 text-sm text-white/58">
                      {primaryFocus.city} · {primaryFocus.localTime}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-2">
            {data.kpis.map((kpi) => (
              <Card key={kpi.label} className="p-5">
                <div className="text-sm text-white/55">{kpi.label}</div>
                <div className="mt-3 text-3xl font-black text-white">{kpi.value}</div>
                <div className="mt-2 text-xs text-white/45">{kpi.caption}</div>
              </Card>
            ))}
          </div>
        </section>

        <section className="grid gap-4 lg:grid-cols-[0.94fr_1.06fr]">
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between gap-3">
                <div>
                  <CardTitle className="flex items-center gap-2">
                    <Activity className="h-5 w-5 text-signal-cyan" />
                    今日焦点赛事
                  </CardTitle>
                  <CardDescription>北京时间 UTC+8 · 按当前日期识别的赛前任务池</CardDescription>
                </div>
                <Badge tone="cyan">{data.focusMatches.length} 场</Badge>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              {data.focusMatches.map((match) => (
                <article key={match.id} className="rounded-lg border border-white/12 bg-white/[0.04] p-4">
                  <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                      <div className="flex flex-wrap gap-2">
                        {match.tags.map((tag) => (
                          <Badge key={tag} tone={tag === "今日焦点" ? "gold" : "muted"}>
                            {tag}
                          </Badge>
                        ))}
                      </div>
                      <h3 className="mt-3 text-xl font-black text-white">
                        {match.home.name} vs {match.away.name}
                      </h3>
                      <p className="mt-1 text-sm text-white/55">
                        {match.stage} · {match.venue} · {match.localTime}
                      </p>
                    </div>
                    <Button asChild variant="secondary">
                      <Link href={`/matches/${match.id}`}>
                        详情分析
                        <ArrowRight className="h-4 w-4" />
                      </Link>
                    </Button>
                  </div>
                  <div className="mt-5">
                    <ProbabilityBars match={match} />
                  </div>
                </article>
              ))}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <TrendingUp className="h-5 w-5 text-gold-400" />
                AI 预测胜率晴雨表
              </CardTitle>
              <CardDescription>用概率环图和信心指数快速观察市场温度</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid gap-4 md:grid-cols-[0.9fr_1.1fr] md:items-center">
                <div className="relative">
                  <WinProbabilityGauge match={primaryFocus} />
                  <div className="pointer-events-none absolute inset-0 grid place-items-center">
                    <div className="text-center">
                      <div className="text-3xl font-black text-white">
                        {percent(primaryFocus.prediction.confidence)}
                      </div>
                      <div className="text-xs uppercase tracking-[0.24em] text-white/45">Confidence</div>
                    </div>
                  </div>
                </div>
                <div className="space-y-4">
                  {data.focusMatches.map((match) => (
                    <div key={match.id} className="rounded-lg border border-white/10 bg-black/18 p-4">
                      <div className="flex items-center justify-between gap-3">
                        <div className="font-semibold text-white">
                          {match.home.code} / {match.away.code}
                        </div>
                        <Badge tone={match.prediction.confidence > 0.7 ? "green" : "gold"}>
                          {percent(match.prediction.confidence)}
                        </Badge>
                      </div>
                      <p className="mt-3 text-sm leading-6 text-white/62">{match.prediction.recommendedLean}</p>
                    </div>
                  ))}
                </div>
              </div>
            </CardContent>
          </Card>
        </section>

        <section id="schedule" className="scroll-mt-6">
          <Card>
            <CardHeader>
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <CardTitle className="flex items-center gap-2">
                    <CalendarDays className="h-5 w-5 text-signal-lime" />
                    2026 世界杯赛程表
                  </CardTitle>
                  <CardDescription>首版原型使用模拟赛程，真实赛程可从后端 API 替换</CardDescription>
                </div>
                <Badge tone="muted">Responsive Table</Badge>
              </div>
            </CardHeader>
            <CardContent>
              <div className="thin-scrollbar overflow-x-auto">
                <div className="min-w-[860px]">
                  <div className="grid grid-cols-[1.05fr_1.2fr_1.45fr_0.9fr_1fr_0.9fr] border-b border-white/10 px-4 pb-3 text-xs font-semibold uppercase tracking-[0.18em] text-white/42">
                    <div>日期</div>
                    <div>阶段</div>
                    <div>对阵</div>
                    <div>胜率</div>
                    <div>盘口</div>
                    <div>操作</div>
                  </div>
                  {data.schedule.map((match) => (
                    <div
                      key={match.id}
                      className="grid grid-cols-[1.05fr_1.2fr_1.45fr_0.9fr_1fr_0.9fr] items-center border-b border-white/8 px-4 py-4 text-sm"
                    >
                      <div>
                        <div className="font-semibold text-white">{match.date}</div>
                        <div className="text-white/45">{match.localTime}</div>
                      </div>
                      <div className="text-white/66">{match.stage}</div>
                      <div>
                        <div className="font-semibold text-white">
                          {match.home.name} vs {match.away.name}
                        </div>
                        <div className="text-white/45">{match.city}</div>
                      </div>
                      <div className="font-semibold text-signal-lime">{percent(match.prediction.homeWin)}</div>
                      <div className="text-white/62">
                        <div>{match.odds.asianLine}</div>
                        <div className="text-white/42">
                          {formatOdds(match.odds.home)} / {formatOdds(match.odds.draw)} / {formatOdds(match.odds.away)}
                        </div>
                      </div>
                      <div>
                        <Button asChild variant="ghost" size="sm">
                          <Link href={`/matches/${match.id}`}>分析</Link>
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </CardContent>
          </Card>
        </section>

        <footer className="flex flex-col gap-3 rounded-lg border border-white/10 bg-black/16 p-4 text-sm text-white/54 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-2">
            <ShieldAlert className="h-4 w-4 text-signal-rose" />
            AI 预测仅用于数据研究和球迷讨论。
          </div>
          <div>WorldCup 2026 Prediction Skill · Frontend Prototype</div>
        </footer>
      </div>
    </main>
  );
}

function TeamToken({ code, name }: { code: string; name: string }) {
  return (
    <div className="min-w-0">
      <div className="mx-auto grid h-14 w-14 place-items-center rounded-full border border-white/16 bg-white/10 text-lg font-black text-white">
        {code}
      </div>
      <div className="mt-2 truncate text-sm font-semibold text-white">{name}</div>
    </div>
  );
}
