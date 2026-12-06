"use client";

import { useQuery } from "@tanstack/react-query";
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { CircleDollarSign, Clock3, Ticket, Wallet } from "lucide-react";
import { adminGet } from "@/services/admin-api";
import { AdminCard } from "@/components/admin/admin-card";
import { PageHeader } from "@/components/admin/page-header";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/utils/cn";

const currency = new Intl.NumberFormat("vi-VN", {
  style: "currency",
  currency: "VND",
});

const STATUS_LABELS = {
  pending: "Chờ xác nhận",
  confirmed: "Đã xác nhận",
  completed: "Hoàn thành",
  cancelled: "Đã hủy",
};

const STATUS_STYLES = {
  pending: "bg-admin-warn",
  confirmed: "bg-admin-info",
  completed: "bg-admin-success",
  cancelled: "bg-admin-danger",
};

const TILE_TONES = {
  navy: "bg-admin-primary-soft text-admin-primary",
  brand: "bg-admin-brand-soft text-admin-brand-ink",
  success: "bg-admin-success-soft text-admin-success",
  info: "bg-admin-info-soft text-admin-info",
};

function StatTile({ label, value, icon: Icon, tone = "navy" }) {
  return (
    <div className="flex items-start gap-4 rounded-admin-lg border border-admin-border bg-admin-surface p-5 shadow-xs">
      <span
        className={cn(
          "flex size-11 shrink-0 items-center justify-center rounded-admin-md",
          TILE_TONES[tone],
        )}
        aria-hidden="true"
      >
        <Icon className="size-5" />
      </span>
      <div className="min-w-0">
        <p className="text-xs font-semibold uppercase tracking-[0.12em] text-admin-muted">
          {label}
        </p>
        <p className="mt-1 truncate font-numeric text-2xl font-extrabold tabular-nums text-admin-ink">
          {value}
        </p>
      </div>
    </div>
  );
}

export function DashboardOverview() {
  const { data, isLoading } = useQuery({
    queryKey: ["admin-dashboard-stats"],
    queryFn: () => adminGet("/admin/dashboard/stats"),
  });

  if (isLoading || !data) {
    return (
      <div className="space-y-4">
        <PageHeader title="Tổng quan" />
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-24 rounded-admin-lg" />
          ))}
        </div>
        <Skeleton className="h-80 rounded-admin-lg" />
      </div>
    );
  }

  const tiles = [
    {
      label: "Vé hôm nay",
      value: data.total_today,
      icon: Ticket,
      tone: "navy",
    },
    {
      label: "Chờ xử lý",
      value: data.pending_total,
      icon: Clock3,
      tone: "brand",
    },
    {
      label: "Doanh thu hôm nay",
      value: currency.format(data.revenue_today),
      icon: Wallet,
      tone: "success",
    },
    {
      label: "Tổng doanh thu",
      value: currency.format(data.total_revenue),
      icon: CircleDollarSign,
      tone: "info",
    },
  ];
  const statusEntries = Object.entries(data.status_counts ?? {});
  const statusTotal = statusEntries.reduce((sum, [, count]) => sum + count, 0);

  return (
    <div>
      <PageHeader title="Tổng quan" description="Thống kê vận hành hôm nay" />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {tiles.map((tile) => (
          <StatTile key={tile.label} {...tile} />
        ))}
      </div>

      <div className="mt-5 grid gap-5 xl:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
        <AdminCard
          title="Doanh thu 12 tháng gần nhất"
          description="Tổng tiền các vé theo tháng"
        >
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data.monthly_revenue}>
                <CartesianGrid
                  vertical={false}
                  stroke="var(--color-admin-border)"
                />
                <XAxis
                  dataKey="month"
                  tick={{ fontSize: 11, fill: "var(--color-admin-muted)" }}
                  tickLine={false}
                  axisLine={false}
                />
                <YAxis
                  tick={{ fontSize: 11, fill: "var(--color-admin-muted)" }}
                  tickLine={false}
                  axisLine={false}
                  width={48}
                  tickFormatter={(v) =>
                    new Intl.NumberFormat("vi-VN", {
                      notation: "compact",
                    }).format(v)
                  }
                />
                <Tooltip
                  cursor={{ fill: "var(--color-admin-primary-soft)" }}
                  formatter={(v) => currency.format(Number(v))}
                />
                <Bar
                  dataKey="total"
                  fill="var(--color-admin-brand)"
                  radius={[6, 6, 0, 0]}
                  maxBarSize={36}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </AdminCard>

        <AdminCard title="Theo trạng thái" description={`${statusTotal} vé`}>
          {statusEntries.length === 0 ? (
            <p className="py-8 text-center text-sm text-admin-muted">
              Chưa có vé nào.
            </p>
          ) : null}
          <ul className="space-y-4">
            {statusEntries.map(([status, count]) => {
              const percent = statusTotal ? (count / statusTotal) * 100 : 0;
              return (
                <li key={status}>
                  <div className="flex items-center justify-between gap-3 text-sm">
                    <span className="flex items-center gap-2 font-medium text-admin-ink">
                      <span
                        className={cn(
                          "size-2.5 rounded-full",
                          STATUS_STYLES[status] ?? "bg-admin-muted",
                        )}
                        aria-hidden="true"
                      />
                      {STATUS_LABELS[status] ?? status}
                    </span>
                    <span className="font-numeric font-bold tabular-nums text-admin-ink">
                      {count}
                    </span>
                  </div>
                  <div className="mt-2 h-2 overflow-hidden rounded-full bg-admin-surface-hover">
                    <div
                      className={cn(
                        "h-full rounded-full",
                        STATUS_STYLES[status] ?? "bg-admin-muted",
                      )}
                      style={{ width: `${percent}%` }}
                    />
                  </div>
                </li>
              );
            })}
          </ul>
        </AdminCard>
      </div>
    </div>
  );
}
