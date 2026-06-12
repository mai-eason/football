"use client";

import {
  PolarAngleAxis,
  PolarGrid,
  PolarRadiusAxis,
  Radar,
  RadarChart,
  ResponsiveContainer,
  Tooltip
} from "recharts";

import type { StrengthMetric } from "@/lib/mock-data";

export function TeamRadarChart({
  data,
  homeName,
  awayName
}: {
  data: StrengthMetric[];
  homeName: string;
  awayName: string;
}) {
  return (
    <div className="h-[320px] w-full">
      <ResponsiveContainer width="100%" height="100%">
        <RadarChart data={data} outerRadius="74%">
          <PolarGrid stroke="rgba(255,255,255,0.16)" />
          <PolarAngleAxis dataKey="metric" tick={{ fill: "rgba(255,255,255,0.72)", fontSize: 12 }} />
          <PolarRadiusAxis angle={90} domain={[0, 100]} tick={false} axisLine={false} />
          <Radar
            name={homeName}
            dataKey="home"
            stroke="#8bdc65"
            fill="#8bdc65"
            fillOpacity={0.22}
            strokeWidth={2}
          />
          <Radar
            name={awayName}
            dataKey="away"
            stroke="#47d7d1"
            fill="#47d7d1"
            fillOpacity={0.18}
            strokeWidth={2}
          />
          <Tooltip
            contentStyle={{
              background: "rgba(6,19,15,0.94)",
              border: "1px solid rgba(255,255,255,0.16)",
              borderRadius: 8,
              color: "#fff"
            }}
          />
        </RadarChart>
      </ResponsiveContainer>
    </div>
  );
}
