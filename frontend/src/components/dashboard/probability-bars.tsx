import { Progress } from "@/components/ui/progress";
import type { ScheduleMatch } from "@/lib/mock-data";
import { percent } from "@/lib/utils";

export function ProbabilityBars({ match }: { match: ScheduleMatch }) {
  const rows = [
    { label: match.home.name, value: match.prediction.homeWin, color: "bg-signal-lime" },
    { label: "平局", value: match.prediction.draw, color: "bg-gold-500" },
    { label: match.away.name, value: match.prediction.awayWin, color: "bg-signal-cyan" }
  ];

  return (
    <div className="space-y-3">
      {rows.map((row) => (
        <div key={row.label} className="space-y-1.5">
          <div className="flex items-center justify-between text-sm">
            <span className="text-white/72">{row.label}</span>
            <span className="font-semibold text-white">{percent(row.value)}</span>
          </div>
          <Progress value={row.value * 100} indicatorClassName={row.color} />
        </div>
      ))}
    </div>
  );
}
