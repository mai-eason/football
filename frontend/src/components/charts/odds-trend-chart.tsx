"use client";

import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis
} from "recharts";

import type { OddsPoint } from "@/lib/mock-data";

export function OddsTrendChart({
  data,
  homeName,
  awayName
}: {
  data: OddsPoint[];
  homeName: string;
  awayName: string;
}) {
  return (
    <div className="h-[320px] w-full">
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={data} margin={{ left: 4, right: 12, top: 8, bottom: 0 }}>
          <CartesianGrid stroke="rgba(255,255,255,0.1)" strokeDasharray="4 4" />
          <XAxis dataKey="time" tick={{ fill: "rgba(255,255,255,0.62)", fontSize: 12 }} />
          <YAxis tick={{ fill: "rgba(255,255,255,0.62)", fontSize: 12 }} width={34} />
          <Tooltip
            contentStyle={{
              background: "rgba(6,19,15,0.94)",
              border: "1px solid rgba(255,255,255,0.16)",
              borderRadius: 8,
              color: "#fff"
            }}
          />
          <Legend wrapperStyle={{ color: "rgba(255,255,255,0.72)", fontSize: 12 }} />
          <Line type="monotone" dataKey="home" name={homeName} stroke="#8bdc65" strokeWidth={2.5} dot />
          <Line type="monotone" dataKey="draw" name="平局" stroke="#d6b15c" strokeWidth={2.5} dot />
          <Line type="monotone" dataKey="away" name={awayName} stroke="#47d7d1" strokeWidth={2.5} dot />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}
