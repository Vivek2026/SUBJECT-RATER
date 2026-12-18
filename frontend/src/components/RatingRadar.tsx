import { PolarAngleAxis, PolarGrid, PolarRadiusAxis, Radar, RadarChart, ResponsiveContainer } from "recharts";
import type { CriterionScore } from "@/lib/types";

export default function RatingRadar({ criteria }: { criteria: CriterionScore[] }) {
  const data = criteria.map((c) => ({ label: c.label, score: c.score }));
  return (
    <div className="h-64 w-full" data-testid="rating-radar-chart">
      <ResponsiveContainer width="100%" height="100%">
        <RadarChart data={data} outerRadius="72%">
          <PolarGrid stroke="#232834" />
          <PolarAngleAxis dataKey="label" tick={{ fill: "#94A3B8", fontSize: 11, fontFamily: "JetBrains Mono Variable" }} />
          <PolarRadiusAxis domain={[0, 10]} tick={false} axisLine={false} />
          <Radar dataKey="score" stroke="#00E5FF" fill="#00E5FF" fillOpacity={0.18} strokeWidth={2} />
        </RadarChart>
      </ResponsiveContainer>
    </div>
  );
}
