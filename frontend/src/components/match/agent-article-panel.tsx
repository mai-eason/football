"use client";

import { useState } from "react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { CopyButton } from "@/components/match/copy-button";
import type { AgentArticle } from "@/lib/mock-data";
import { cn } from "@/lib/utils";

const tabs = [
  { key: "A", label: "专业深度" },
  { key: "B", label: "小红书/抖音" },
  { key: "C", label: "风险提示" }
] as const;

export function AgentArticlePanel({ article }: { article: AgentArticle }) {
  const [active, setActive] = useState<(typeof tabs)[number]["key"]>("A");
  const textByTab = {
    A: article.versionA,
    B: article.versionB,
    C: article.versionC
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap gap-2">
          {tabs.map((tab) => (
            <Button
              key={tab.key}
              type="button"
              variant={active === tab.key ? "default" : "secondary"}
              size="sm"
              onClick={() => setActive(tab.key)}
              className={cn(active === tab.key ? "text-black" : "text-white")}
            >
              {tab.label}
            </Button>
          ))}
        </div>
        <CopyButton text={article.versionB} />
      </div>

      <div className="rounded-lg border border-white/12 bg-black/18 p-5">
        <div className="mb-4 flex flex-wrap items-center gap-2">
          <Badge tone={active === "C" ? "rose" : active === "B" ? "cyan" : "gold"}>
            Version {active}
          </Badge>
          <span className="text-sm text-white/54">Agent Writer Mock Output</span>
        </div>
        <p className="whitespace-pre-wrap text-[15px] leading-8 text-white/82">{textByTab[active]}</p>
      </div>
    </div>
  );
}
