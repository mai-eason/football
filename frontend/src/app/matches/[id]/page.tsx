import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, BrainCircuit, CopyCheck, LineChart, Radar, ShieldAlert } from "lucide-react";

import { OddsTrendChart } from "@/components/charts/odds-trend-chart";
import { TeamRadarChart } from "@/components/charts/team-radar-chart";
import { ProbabilityBars } from "@/components/dashboard/probability-bars";
import { AgentArticlePanel } from "@/components/match/agent-article-panel";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { getMatchDetailPayload } from "@/lib/live-data";
import { formatOdds, percent } from "@/lib/utils";

type PageProps = {
  params: Promise<{ id: string }>;
};

export const dynamic = "force-dynamic";

export default async function MatchDetailPage({ params }: PageProps) {
  const { id } = await params;
  const match = await getMatchDetailPayload(id);

  if (!match) {
    notFound();
  }

  return (
    <main className="min-h-screen px-4 py-4 sm:px-6 lg:px-8">
      <div className="mx-auto flex w-full max-w-7xl flex-col gap-6">
        <header className="flex flex-col gap-4 rounded-lg border border-white/10 bg-black/18 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
          <Button asChild variant="ghost" className="w-fit">
            <Link href="/">
              <ArrowLeft className="h-4 w-4" />
              返回大盘
            </Link>
          </Button>
          <div className="flex flex-wrap gap-2">
            {match.tags.map((tag) => (
              <Badge key={tag} tone={tag === "今日焦点" ? "gold" : "cyan"}>
                {tag}
              </Badge>
            ))}
          </div>
        </header>

        <section className="glass-panel rounded-lg p-5 sm:p-7">
          <div className="grid gap-8 lg:grid-cols-[1fr_0.86fr] lg:items-center">
            <div>
              <p className="text-sm font-semibold uppercase tracking-[0.28em] text-gold-400">{match.stage}</p>
              <div className="mt-5 grid grid-cols-[1fr_auto_1fr] items-center gap-3">
                <TeamHero code={match.home.code} name={match.home.name} rank={match.home.fifaRank} />
                <div className="rounded-full border border-white/16 bg-white/8 px-4 py-2 text-sm font-black text-white">
                  VS
                </div>
                <TeamHero code={match.away.code} name={match.away.name} rank={match.away.fifaRank} />
              </div>
              <div className="mt-6 grid gap-3 text-sm text-white/58 sm:grid-cols-3">
                <div className="rounded-lg border border-white/10 bg-black/18 p-3">
                  <div className="text-white/42">比赛时间</div>
                  <div className="mt-1 font-semibold text-white">
                    {match.date} {match.localTime}
                  </div>
                </div>
                <div className="rounded-lg border border-white/10 bg-black/18 p-3">
                  <div className="text-white/42">比赛场馆</div>
                  <div className="mt-1 font-semibold text-white">{match.venue}</div>
                </div>
                <div className="rounded-lg border border-white/10 bg-black/18 p-3">
                  <div className="text-white/42">推荐倾向</div>
                  <div className="mt-1 font-semibold text-gold-400">{match.prediction.recommendedLean}</div>
                </div>
              </div>
            </div>

            <Card className="bg-black/20">
              <CardHeader>
                <CardTitle>AI 胜率模型</CardTitle>
                <CardDescription>胜平负概率和模型信心指数</CardDescription>
              </CardHeader>
              <CardContent>
                <ProbabilityBars match={match} />
                <div className="mt-5 grid grid-cols-3 gap-3 text-center">
                  <ProbabilityPill label="主胜" value={match.prediction.homeWin} />
                  <ProbabilityPill label="平局" value={match.prediction.draw} />
                  <ProbabilityPill label="客胜" value={match.prediction.awayWin} />
                </div>
              </CardContent>
            </Card>
          </div>
        </section>

        <section className="grid gap-4 lg:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Radar className="h-5 w-5 text-signal-lime" />
                两队硬实力对比
              </CardTitle>
              <CardDescription>雷达维度：进攻、防守、战意、声望、板凳深度</CardDescription>
            </CardHeader>
            <CardContent>
              <TeamRadarChart data={match.strengthRadar} homeName={match.home.name} awayName={match.away.name} />
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <LineChart className="h-5 w-5 text-gold-400" />
                赔率走势图
              </CardTitle>
              <CardDescription>胜平负欧指从开盘到即时的变化趋势</CardDescription>
            </CardHeader>
            <CardContent>
              <OddsTrendChart data={match.oddsTrend} homeName={match.home.name} awayName={match.away.name} />
            </CardContent>
          </Card>
        </section>

        <section className="grid gap-4 lg:grid-cols-[0.72fr_1.28fr]">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <BrainCircuit className="h-5 w-5 text-signal-cyan" />
                模型摘要
              </CardTitle>
              <CardDescription>盘口、伤停和战术变量</CardDescription>
            </CardHeader>
            <CardContent className="space-y-5">
              <div className="grid grid-cols-3 gap-3">
                <MarketStat label="主胜" value={formatOdds(match.odds.home)} />
                <MarketStat label="平" value={formatOdds(match.odds.draw)} />
                <MarketStat label="客胜" value={formatOdds(match.odds.away)} />
              </div>
              <div className="rounded-lg border border-white/12 bg-black/18 p-4">
                <div className="text-sm font-semibold text-white">盘口</div>
                <div className="mt-3 space-y-2 text-sm text-white/64">
                  <div>亚指：{match.odds.asianLine}</div>
                  <div>大小球：{match.odds.totalLine}</div>
                  <div>模型信心：{percent(match.prediction.confidence)}</div>
                </div>
              </div>
              <InfoList title="伤停情况" items={match.injuries} />
              <InfoList title="战术观察" items={match.tacticalNotes} />
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <CardTitle className="flex items-center gap-2">
                    <CopyCheck className="h-5 w-5 text-gold-400" />
                    AI 推荐专栏
                  </CardTitle>
                  <CardDescription>Agent 自动生成的深度预测文章与短视频文案</CardDescription>
                </div>
                <Badge tone="gold">Agent Writer</Badge>
              </div>
            </CardHeader>
            <CardContent>
              <AgentArticlePanel article={match.agentArticle} />
            </CardContent>
          </Card>
        </section>

        <footer className="rounded-lg border border-signal-rose/25 bg-signal-rose/10 p-4 text-sm leading-7 text-white/68">
          <div className="flex items-start gap-2">
            <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-signal-rose" />
            <span>
              本页面为 Mock 数据原型，投注相关内容仅作模型研究和风险教育展示，不构成实际投注建议。
            </span>
          </div>
        </footer>
      </div>
    </main>
  );
}

function TeamHero({ code, name, rank }: { code: string; name: string; rank: number }) {
  return (
    <div className="min-w-0 text-center">
      <div className="mx-auto grid h-16 w-16 place-items-center rounded-full border border-white/16 bg-white/10 text-xl font-black text-white sm:h-20 sm:w-20">
        {code}
      </div>
      <h1 className="mt-3 truncate text-2xl font-black text-white sm:text-4xl">{name}</h1>
      <div className="mt-1 text-sm text-white/45">FIFA Rank {rank}</div>
    </div>
  );
}

function ProbabilityPill({ label, value }: { label: string; value: number }) {
  return (
    <div className="rounded-lg border border-white/10 bg-white/[0.04] p-3">
      <div className="text-xs text-white/42">{label}</div>
      <div className="mt-1 text-lg font-black text-white">{percent(value)}</div>
    </div>
  );
}

function MarketStat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-lg border border-white/10 bg-white/[0.04] p-3 text-center">
      <div className="text-xs text-white/42">{label}</div>
      <div className="mt-1 text-lg font-black text-white">{value}</div>
    </div>
  );
}

function InfoList({ title, items }: { title: string; items: string[] }) {
  return (
    <div>
      <div className="text-sm font-semibold text-white">{title}</div>
      <ul className="mt-3 space-y-2 text-sm leading-6 text-white/62">
        {items.map((item) => (
          <li key={item} className="rounded-lg border border-white/10 bg-white/[0.04] px-3 py-2">
            {item}
          </li>
        ))}
      </ul>
    </div>
  );
}
