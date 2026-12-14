import {
  Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis,
} from "recharts";
import { DS } from "@/lib/design-system";
import { ChartSkeleton } from "@/components/shared/Skeleton";
import { NoDataChartEmptyState } from "@/components/shared/EmptyState";
import { useHouseholdAnalytics } from "@/hooks/useHousehold";
import { formatShortVND, formatVND } from "@/utils/format";
import { buildGroupSpendingChart, formatMonthLabel } from "@/utils/household";
import { useT } from "@/i18n";

/** Chi tiêu đồ dùng 6 tháng gần nhất, cột chồng theo nhóm người dùng tự tạo. */
export const HouseholdAnalyticsSection = () => {
  const { data, isLoading } = useHouseholdAnalytics();
  const t = useT();

  if (isLoading) return <ChartSkeleton />;
  if (!data || data.breakdown.length === 0) {
    return <div className={DS.card}><NoDataChartEmptyState /></div>;
  }

  const { rows, series } = buildGroupSpendingChart(data.breakdown, {
    noGroup: t("hh.groupNone"),
    other: t("hh.chartOther"),
  });
  const nameOf = new Map(series.map((s) => [s.key, s.name]));
  const grandTotal = series.reduce((a, s) => a + s.total, 0);

  const changeText =
    data.percentageChange === null
      ? t("household.noPrevMonth")
      : t("household.vsLastMonth", {
          pct: `${data.percentageChange >= 0 ? "+" : ""}${data.percentageChange.toFixed(1)}`,
        });

  return (
    <div className="flex flex-col gap-3">
      <div>
        <h2 className={DS.heading2}>{t("household.title")}</h2>
        <p className={DS.muted}>
          {t("household.monthSpent", { amount: formatVND(data.currentMonthTotal), change: changeText })}
        </p>
      </div>

      <div className={DS.card}>
        <h3 className={`${DS.heading3} mb-1`}>{t("household.chartTitle")}</h3>
        <p className="text-xs text-text-muted mb-4">{t("hh.chartDesc")}</p>

        <ResponsiveContainer width="100%" height={260}>
          <BarChart data={rows} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="var(--color-surface-border, #e2e8f0)" vertical={false} />
            <XAxis dataKey="month" tickFormatter={formatMonthLabel} tick={{ fontSize: 11, fill: "#94a3b8" }} axisLine={false} tickLine={false} />
            <YAxis tickFormatter={formatShortVND} tick={{ fontSize: 11, fill: "#94a3b8" }} axisLine={false} tickLine={false} width={44} />
            <Tooltip
              formatter={(value, key) => [formatVND(Number(value)), nameOf.get(String(key)) ?? String(key)]}
              labelFormatter={(label) => formatMonthLabel(String(label))}
              labelClassName="text-text-primary font-semibold"
            />
            {/* Cùng stackId -> các Bar chồng lên nhau thành 1 cột; lớp trên cùng bo góc */}
            {series.map((s, i) => (
              <Bar
                key={s.key}
                dataKey={s.key}
                name={s.name}
                stackId="household"
                fill={s.color}
                radius={i === series.length - 1 ? [4, 4, 0, 0] : [0, 0, 0, 0]}
              />
            ))}
          </BarChart>
        </ResponsiveContainer>

        {/* Chú thích: tên nhóm + tổng 6 tháng + tỷ lệ */}
        <ul className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-2" aria-label={t("hh.chartLegend")}>
          {series.map((s) => (
            <li key={s.key} className="flex items-center gap-2 text-sm min-w-0">
              <span className="h-2.5 w-2.5 rounded-full shrink-0" style={{ backgroundColor: s.color }} aria-hidden="true" />
              <span className="truncate text-text-primary">{s.name}</span>
              <span className="ml-auto tabular-nums text-text-secondary">{formatVND(s.total)}</span>
              <span className="w-10 text-right tabular-nums text-xs text-text-muted">
                {grandTotal > 0 ? Math.round((s.total / grandTotal) * 100) : 0}%
              </span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
};
