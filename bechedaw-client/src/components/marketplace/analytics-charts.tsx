"use client";

import { useId } from "react";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { formatTaka } from "@/lib/format";
import type {
  ApplicationTrendPoint,
  ListingStatusPoint,
  MonthlyOrderPoint,
  MonthlyRevenuePoint,
  OrderStatusPoint,
  PopularCategory,
  SellerPerformance,
} from "@/lib/types";
import {
  EmptyState,
  SectionCard,
} from "@/components/marketplace/dashboard-ui";

const CHART_COLORS = {
  primary: "#0f766e",
  secondary: "#5a9e93",
  accent: "#f5bc54",
  brown: "#c98a5b",
  gray: "#94a3b8",
  danger: "#dc2626",
};

const TOOLTIP_STYLE = {
  borderRadius: 12,
  border: "1px solid #e4e9e2",
  fontSize: 12,
  boxShadow: "0 10px 30px rgba(32, 52, 49, 0.08)",
};

const AXIS_TICK = { fontSize: 11, fill: "#6d7c77" };

const compactNumber = (value: number): string =>
  value >= 1000000
    ? `${Math.round((value / 1000000) * 10) / 10}m`
    : value >= 1000
      ? `${Math.round((value / 1000) * 10) / 10}k`
      : String(value);

const statusColor = (status: string): string => {
  switch (status) {
    case "active":
      return CHART_COLORS.primary;
    case "pending":
      return CHART_COLORS.accent;
    case "sold":
      return CHART_COLORS.secondary;
    case "rejected":
    case "cancelled":
    case "refunded":
      return CHART_COLORS.danger;
    case "delivered":
      return CHART_COLORS.primary;
    case "confirmed":
      return CHART_COLORS.secondary;
    case "shipped":
      return CHART_COLORS.brown;
    default:
      return CHART_COLORS.gray;
  }
};

export function RevenueTrendCard({
  data,
  title = "Monthly revenue trend",
  subtitle = "Paid order revenue over the last 12 months.",
}: {
  data: MonthlyRevenuePoint[];
  title?: string;
  subtitle?: string;
}) {
  const gradientId = useId().replaceAll(":", "");
  const hasRevenue = data.some((point) => point.revenue > 0);

  return (
    <SectionCard title={title}>
      <p className="mb-4 text-xs text-muted-foreground">{subtitle}</p>
      {hasRevenue ? (
        <div className="h-64 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart
              data={data}
              margin={{ top: 8, right: 8, left: 0, bottom: 0 }}
            >
              <defs>
                <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#0f766e" stopOpacity={0.3} />
                  <stop offset="100%" stopColor="#0f766e" stopOpacity={0.02} />
                </linearGradient>
              </defs>
              <CartesianGrid
                strokeDasharray="3 3"
                vertical={false}
                stroke="#e4e9e2"
              />
              <XAxis
                dataKey="label"
                tickLine={false}
                axisLine={false}
                tick={AXIS_TICK}
              />
              <YAxis
                tickLine={false}
                axisLine={false}
                width={52}
                tick={AXIS_TICK}
                tickFormatter={(value) => compactNumber(Number(value))}
              />
              <Tooltip
                contentStyle={TOOLTIP_STYLE}
                formatter={(value) => [formatTaka(Number(value)), "Revenue"]}
              />
              <Area
                type="monotone"
                dataKey="revenue"
                name="Revenue"
                stroke="#0f766e"
                strokeWidth={2.5}
                fill={`url(#${gradientId})`}
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      ) : (
        <EmptyState text="No paid revenue in the last 12 months yet." />
      )}
    </SectionCard>
  );
}

export function OrderTrendCard({
  data,
  title = "Monthly order trend",
  subtitle = "Orders placed and paid orders over the last 12 months.",
}: {
  data: MonthlyOrderPoint[];
  title?: string;
  subtitle?: string;
}) {
  const hasOrders = data.some((point) => point.orders > 0);

  return (
    <SectionCard title={title}>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <p className="text-xs text-muted-foreground">{subtitle}</p>
        <div className="flex items-center gap-3 text-[11px] font-bold text-muted-foreground">
          <span className="inline-flex items-center gap-1.5">
            <span className="size-2.5 rounded-full bg-primary" /> Orders
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="size-2.5 rounded-full bg-accent" /> Paid
          </span>
        </div>
      </div>
      {hasOrders ? (
        <div className="h-64 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={data}
              margin={{ top: 8, right: 8, left: 0, bottom: 0 }}
              barGap={4}
            >
              <CartesianGrid
                strokeDasharray="3 3"
                vertical={false}
                stroke="#e4e9e2"
              />
              <XAxis
                dataKey="label"
                tickLine={false}
                axisLine={false}
                tick={AXIS_TICK}
              />
              <YAxis
                allowDecimals={false}
                tickLine={false}
                axisLine={false}
                width={36}
                tick={AXIS_TICK}
              />
              <Tooltip
                contentStyle={TOOLTIP_STYLE}
                cursor={{ fill: "rgba(15, 118, 110, 0.06)" }}
              />
              <Bar
                dataKey="orders"
                name="Orders"
                fill="#0f766e"
                radius={[5, 5, 0, 0]}
                maxBarSize={18}
              />
              <Bar
                dataKey="paidOrders"
                name="Paid orders"
                fill="#f5bc54"
                radius={[5, 5, 0, 0]}
                maxBarSize={18}
              />
            </BarChart>
          </ResponsiveContainer>
        </div>
      ) : (
        <EmptyState text="No orders in the last 12 months yet." />
      )}
    </SectionCard>
  );
}

function StatusDonutCard({
  title,
  data,
  unitSingular,
  unitPlural,
}: {
  title: string;
  data: Array<{ status: string; count: number }>;
  unitSingular: string;
  unitPlural: string;
}) {
  const visible = data.filter((item) => item.count > 0);
  const total = data.reduce((sum, item) => sum + item.count, 0);

  return (
    <SectionCard title={title}>
      {visible.length ? (
        <>
          <div className="relative h-56 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={visible}
                  dataKey="count"
                  nameKey="status"
                  innerRadius="58%"
                  outerRadius="82%"
                  paddingAngle={2}
                  stroke="none"
                >
                  {visible.map((item) => (
                    <Cell
                      key={item.status}
                      fill={statusColor(item.status)}
                    />
                  ))}
                </Pie>
                <Tooltip
                  contentStyle={TOOLTIP_STYLE}
                  formatter={(value, name) => [
                    `${value} ${Number(value) === 1 ? unitSingular : unitPlural}`,
                    String(name),
                  ]}
                />
              </PieChart>
            </ResponsiveContainer>
            <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
              <strong className="text-2xl font-extrabold">{total}</strong>
              <span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                {unitPlural}
              </span>
            </div>
          </div>
          <div className="mt-3 grid grid-cols-2 gap-x-4 gap-y-2">
            {data.map((item) => (
              <div
                key={item.status}
                className="flex items-center justify-between gap-2 text-xs"
              >
                <span className="inline-flex items-center gap-2 capitalize text-muted-foreground">
                  <span
                    className="size-2.5 rounded-full"
                    style={{ backgroundColor: statusColor(item.status) }}
                  />
                  {item.status.replaceAll("-", " ")}
                </span>
                <strong>{item.count}</strong>
              </div>
            ))}
          </div>
        </>
      ) : (
        <EmptyState text={`No ${unitPlural} yet.`} />
      )}
    </SectionCard>
  );
}

export function ListingStatusCard({
  data,
  title = "Listing status distribution",
}: {
  data: ListingStatusPoint[];
  title?: string;
}) {
  return (
    <StatusDonutCard
      title={title}
      data={data}
      unitSingular="listing"
      unitPlural="listings"
    />
  );
}

export function OrderStatusCard({
  data,
  title = "Order status distribution",
}: {
  data: OrderStatusPoint[];
  title?: string;
}) {
  return (
    <StatusDonutCard
      title={title}
      data={data}
      unitSingular="order"
      unitPlural="orders"
    />
  );
}

export function PopularCategoriesCard({
  data,
  title = "Most popular categories",
}: {
  data: PopularCategory[];
  title?: string;
}) {
  const rows = data.slice(0, 8);
  const chartHeight = Math.max(200, rows.length * 40 + 32);

  return (
    <SectionCard title={title}>
      <p className="mb-4 text-xs text-muted-foreground">
        Categories ranked by listing count.
      </p>
      {rows.length ? (
        <div style={{ height: chartHeight }} className="w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={rows}
              layout="vertical"
              margin={{ top: 4, right: 24, left: 4, bottom: 4 }}
            >
              <CartesianGrid
                strokeDasharray="3 3"
                horizontal={false}
                stroke="#e4e9e2"
              />
              <XAxis
                type="number"
                allowDecimals={false}
                tickLine={false}
                axisLine={false}
                tick={AXIS_TICK}
              />
              <YAxis
                type="category"
                dataKey="name"
                width={112}
                tickLine={false}
                axisLine={false}
                tick={{ fontSize: 11, fill: "#203431" }}
              />
              <Tooltip
                contentStyle={TOOLTIP_STYLE}
                cursor={{ fill: "rgba(15, 118, 110, 0.06)" }}
                formatter={(value) => [`${value} listings`, "Listings"]}
              />
              <Bar
                dataKey="listingCount"
                name="Listings"
                fill="#0f766e"
                radius={[0, 6, 6, 0]}
                barSize={16}
              />
            </BarChart>
          </ResponsiveContainer>
        </div>
      ) : (
        <EmptyState text="No listings yet." />
      )}
    </SectionCard>
  );
}

export function ApprovalTrendsCard({
  data,
  title = "Seller application approval trends",
}: {
  data: ApplicationTrendPoint[];
  title?: string;
}) {
  const hasTrend = data.some(
    (point) => point.approved > 0 || point.rejected > 0,
  );

  return (
    <SectionCard title={title}>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <p className="text-xs text-muted-foreground">
          Applications reviewed per month over the last 12 months.
        </p>
        <div className="flex items-center gap-3 text-[11px] font-bold text-muted-foreground">
          <span className="inline-flex items-center gap-1.5">
            <span className="size-2.5 rounded-full bg-primary" /> Approved
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="size-2.5 rounded-full bg-destructive" /> Rejected
          </span>
        </div>
      </div>
      {hasTrend ? (
        <div className="h-64 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={data}
              margin={{ top: 8, right: 8, left: 0, bottom: 0 }}
              barGap={4}
            >
              <CartesianGrid
                strokeDasharray="3 3"
                vertical={false}
                stroke="#e4e9e2"
              />
              <XAxis
                dataKey="label"
                tickLine={false}
                axisLine={false}
                tick={AXIS_TICK}
              />
              <YAxis
                allowDecimals={false}
                tickLine={false}
                axisLine={false}
                width={36}
                tick={AXIS_TICK}
              />
              <Tooltip
                contentStyle={TOOLTIP_STYLE}
                cursor={{ fill: "rgba(15, 118, 110, 0.06)" }}
              />
              <Bar
                dataKey="approved"
                name="Approved"
                fill="#0f766e"
                radius={[5, 5, 0, 0]}
                maxBarSize={18}
              />
              <Bar
                dataKey="rejected"
                name="Rejected"
                fill="#dc2626"
                radius={[5, 5, 0, 0]}
                maxBarSize={18}
              />
            </BarChart>
          </ResponsiveContainer>
        </div>
      ) : (
        <EmptyState text="No seller applications reviewed in the last 12 months yet." />
      )}
    </SectionCard>
  );
}

export function SellerPerformanceCard({
  rows,
  title = "Seller performance",
}: {
  rows: SellerPerformance[];
  title?: string;
}) {
  return (
    <SectionCard title={title}>
      <p className="mb-4 text-xs text-muted-foreground">
        Total listings, orders, and revenue per seller.
      </p>
      {rows.length ? (
        <div className="flex flex-col">
          {rows.map((seller, index) => (
            <div
              key={seller.sellerId || `seller-${index}`}
              className="flex flex-wrap items-center justify-between gap-3 border-b border-border py-3 first:pt-0 last:border-b-0 last:pb-0"
            >
              <div className="min-w-0">
                <strong className="block break-words">{seller.name}</strong>
                <p className="mt-0.5 break-words text-xs text-muted-foreground">
                  {seller.email || "No email"}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-5 text-xs">
                <span>
                  <strong className="text-sm">{seller.totalListings}</strong>{" "}
                  <span className="text-muted-foreground">listings</span>
                </span>
                <span>
                  <strong className="text-sm">{seller.totalOrders}</strong>{" "}
                  <span className="text-muted-foreground">orders</span>
                </span>
                <strong className="text-sm text-primary">
                  {formatTaka(seller.totalRevenue)}
                </strong>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <EmptyState text="No sellers yet." />
      )}
    </SectionCard>
  );
}
