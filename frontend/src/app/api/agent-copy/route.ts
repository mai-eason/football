import { NextResponse } from "next/server";

import { getMatchDetailPayload } from "@/lib/live-data";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const body = (await request.json().catch(() => null)) as { matchId?: string; version?: "A" | "B" | "C" } | null;
  const matchId = body?.matchId;
  const version = body?.version ?? "B";

  if (!matchId) {
    return NextResponse.json({ error: "matchId is required" }, { status: 400 });
  }

  const match = await getMatchDetailPayload(matchId);
  if (!match) {
    return NextResponse.json({ error: "Match not found" }, { status: 404 });
  }

  const textByVersion = {
    A: match.agentArticle.versionA,
    B: match.agentArticle.versionB,
    C: match.agentArticle.versionC
  };

  return NextResponse.json({
    matchId,
    version,
    platformHint: version === "B" ? "douyin-xiaohongshu" : "site-column",
    text: textByVersion[version]
  });
}
