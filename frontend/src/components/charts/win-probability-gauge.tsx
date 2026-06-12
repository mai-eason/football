"use client";

import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from "recharts";

import type { ScheduleMatch } from "@/lib/mock-data";
import { percent } from "@/lib/utils";

const COLORS = ["#8bdc65", "#d6b15c", "#47d7d1"];

export function WinProbabilityGauge({ match }: { match: ScheduleMatch }) {
  const data = [
    { name: match.home.name, value: match.prediction.homeWin },
    { name: "平局", value: match.prediction.draw },
    { name: match.away.name, value: match.prediction.awayWin }
  ];

  return (
    <div className="h-48 w-full sm:h-56">
      <ResponsiveContainer width="100%" height="100%">
        <PieChart>
          <Pie
            data={data}
            dataKey="value"
            nameKey="name"
            innerRadius="58%"
            outerRadius="82%"
            paddingAngle={3}
            stroke="rgba(255,255,255,0.14)"
            strokeWidth={1}
          >
            {data.map((entry, index) => (
              <Cell key={entry.name} fill={COLORS[index]} />
            ))}
          </Pie>
          <Tooltip
            formatter={(value: number) => percent(value)}
            contentStyle={{
              background: "rgba(6,19,15,0.94)",
              border: "1px solid rgba(255,255,255,0.16)",
              borderRadius: 8,
              color: "#fff"
            }}
          />
        </PieChart>
      </ResponsiveContainer>
    </div>
  );
}
