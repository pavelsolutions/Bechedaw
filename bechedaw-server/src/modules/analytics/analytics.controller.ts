import type { Request, Response } from "express";
import mongoose, { Types } from "mongoose";
import type { AuthContext } from "../../middlewares/auth.js";

const TREND_MONTHS = 12;

const LISTING_STATUS_ORDER = [
  "active",
  "pending",
  "sold",
  "rejected",
] as const;
const ORDER_STATUS_ORDER = [
  "pending",
  "confirmed",
  "shipped",
  "delivered",
  "cancelled",
  "refunded",
] as const;
const APPLICATION_STATUS_ORDER = ["pending", "approved", "rejected"] as const;

type ListingStatusKey = (typeof LISTING_STATUS_ORDER)[number];
type OrderStatusKey = (typeof ORDER_STATUS_ORDER)[number];
type ApplicationStatusKey = (typeof APPLICATION_STATUS_ORDER)[number];

type MonthMeta = { month: string; label: string };
type RevenueTrendPoint = MonthMeta & { revenue: number; paidOrders: number };
type OrderTrendPoint = MonthMeta & {
  orders: number;
  paidOrders: number;
  revenue: number;
};

type ListingSummary = {
  totalListings: number;
  totalViews: number;
  activeListings: number;
  pendingListings: number;
  soldListings: number;
  rejectedListings: number;
};

type OrderSummary = {
  totalOrders: number;
  paidOrders: number;
  totalRevenue: number;
  deliveredOrders: number;
  activeOrders: number;
  cancelledOrders: number;
};

type BuyerOrderSummary = {
  totalOrders: number;
  paidOrders: number;
  totalSpent: number;
  deliveredOrders: number;
  activeOrders: number;
  cancelledOrders: number;
};

type ReviewSummary = {
  totalReviews: number;
  averageRating: number;
};

type UsersSummary = {
  totalUsers: number;
  totalSellers: number;
  totalBuyers: number;
  bannedUsers: number;
};

type PopularCategory = {
  categoryId: string;
  name: string;
  listingCount: number;
  totalValue: number;
};

type SellerPerformanceRow = {
  sellerId: string;
  name: string;
  email: string;
  totalListings: number;
  activeListings: number;
  totalOrders: number;
  paidOrders: number;
  totalRevenue: number;
};

const asNumber = (value: unknown): number =>
  typeof value === "number" && Number.isFinite(value) ? value : 0;

const round2 = (value: number): number => Math.round(value * 100) / 100;

const buildMonthWindow = (months = TREND_MONTHS) => {
  const now = new Date();
  const currentMonthStart = new Date(
    Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1),
  );
  const points: MonthMeta[] = [];

  for (let offset = months - 1; offset >= 0; offset -= 1) {
    const date = new Date(
      Date.UTC(
        currentMonthStart.getUTCFullYear(),
        currentMonthStart.getUTCMonth() - offset,
        1,
      ),
    );
    const month = `${date.getUTCFullYear()}-${String(
      date.getUTCMonth() + 1,
    ).padStart(2, "0")}`;
    points.push({
      month,
      label: date.toLocaleString("en-US", {
        month: "short",
        timeZone: "UTC",
      }),
    });
  }

  const start = new Date(
    Date.UTC(
      currentMonthStart.getUTCFullYear(),
      currentMonthStart.getUTCMonth() - (months - 1),
      1,
    ),
  );

  return { points, start };
};

const buildRevenueTrend = async (
  match: Record<string, unknown>,
  points: MonthMeta[],
  start: Date,
): Promise<RevenueTrendPoint[]> => {
  const rows = (await mongoose.connection
    .collection("orders")
    .aggregate([
      {
        $match: {
          ...match,
          paymentStatus: "paid",
          createdAt: { $gte: start },
        },
      },
      {
        $group: {
          _id: { $dateToString: { format: "%Y-%m", date: "$createdAt" } },
          revenue: { $sum: "$amount" },
          paidOrders: { $sum: 1 },
        },
      },
      {
        $project: {
          _id: 0,
          month: "$_id",
          revenue: 1,
          paidOrders: 1,
        },
      },
      { $sort: { month: 1 } },
    ])
    .toArray()) as Array<{
    month?: string;
    revenue?: number;
    paidOrders?: number;
  }>;

  const byMonth = new Map(rows.map((row) => [String(row.month ?? ""), row]));

  return points.map((point) => {
    const row = byMonth.get(point.month);
    return {
      ...point,
      revenue: asNumber(row?.revenue),
      paidOrders: asNumber(row?.paidOrders),
    };
  });
};

const buildOrderTrend = async (
  match: Record<string, unknown>,
  points: MonthMeta[],
  start: Date,
): Promise<OrderTrendPoint[]> => {
  const rows = (await mongoose.connection
    .collection("orders")
    .aggregate([
      {
        $match: {
          ...match,
          createdAt: { $gte: start },
        },
      },
      {
        $group: {
          _id: { $dateToString: { format: "%Y-%m", date: "$createdAt" } },
          orders: { $sum: 1 },
          paidOrders: {
            $sum: { $cond: [{ $eq: ["$paymentStatus", "paid"] }, 1, 0] },
          },
          revenue: {
            $sum: {
              $cond: [{ $eq: ["$paymentStatus", "paid"] }, "$amount", 0],
            },
          },
        },
      },
      {
        $project: {
          _id: 0,
          month: "$_id",
          orders: 1,
          paidOrders: 1,
          revenue: 1,
        },
      },
      { $sort: { month: 1 } },
    ])
    .toArray()) as Array<{
    month?: string;
    orders?: number;
    paidOrders?: number;
    revenue?: number;
  }>;

  const byMonth = new Map(rows.map((row) => [String(row.month ?? ""), row]));

  return points.map((point) => {
    const row = byMonth.get(point.month);
    return {
      ...point,
      orders: asNumber(row?.orders),
      paidOrders: asNumber(row?.paidOrders),
      revenue: asNumber(row?.revenue),
    };
  });
};

const buildListingStatusDistribution = async (
  match: Record<string, unknown>,
): Promise<Array<{ status: string; count: number }>> => {
  const rows = (await mongoose.connection
    .collection("listings")
    .aggregate([
      { $match: match },
      { $group: { _id: "$status", count: { $sum: 1 } } },
      {
        $project: {
          _id: 0,
          status: {
            $switch: {
              branches: [
                { case: { $eq: ["$_id", "approved"] }, then: "active" },
                { case: { $eq: ["$_id", "pending"] }, then: "pending" },
                { case: { $eq: ["$_id", "sold"] }, then: "sold" },
                { case: { $eq: ["$_id", "rejected"] }, then: "rejected" },
              ],
              default: "other",
            },
          },
          count: 1,
        },
      },
    ])
    .toArray()) as Array<{ status?: string; count?: number }>;

  const counts = new Map<string, number>();
  for (const row of rows) {
    if (!row.status) continue;
    counts.set(row.status, (counts.get(row.status) ?? 0) + asNumber(row.count));
  }

  const distribution: Array<{ status: string; count: number }> =
    LISTING_STATUS_ORDER.map((status) => ({
      status,
      count: counts.get(status) ?? 0,
    }));

  const other = counts.get("other") ?? 0;
  if (other > 0) distribution.push({ status: "other", count: other });

  return distribution;
};

const buildOrderStatusDistribution = async (
  match: Record<string, unknown>,
): Promise<Array<{ status: OrderStatusKey; count: number }>> => {
  const rows = (await mongoose.connection
    .collection("orders")
    .aggregate([
      { $match: match },
      { $group: { _id: "$status", count: { $sum: 1 } } },
      { $project: { _id: 0, status: "$_id", count: 1 } },
    ])
    .toArray()) as Array<{ status?: string; count?: number }>;

  const counts = new Map<string, number>();
  for (const row of rows) {
    if (!row.status) continue;
    counts.set(row.status, asNumber(row.count));
  }

  return ORDER_STATUS_ORDER.map((status) => ({
    status,
    count: counts.get(status) ?? 0,
  }));
};

const buildPopularCategories = async (
  match: Record<string, unknown>,
): Promise<PopularCategory[]> => {
  const rows = (await mongoose.connection
    .collection("listings")
    .aggregate([
      { $match: match },
      {
        $group: {
          _id: "$categoryId",
          listingCount: { $sum: 1 },
          totalValue: { $sum: "$price" },
        },
      },
      {
        $lookup: {
          from: "categories",
          localField: "_id",
          foreignField: "_id",
          as: "category",
        },
      },
      { $unwind: { path: "$category", preserveNullAndEmptyArrays: true } },
      {
        $project: {
          _id: 0,
          categoryId: "$_id",
          name: { $ifNull: ["$category.name", "Uncategorized"] },
          listingCount: 1,
          totalValue: 1,
        },
      },
      { $sort: { listingCount: -1, name: 1 } },
      { $limit: 8 },
    ])
    .toArray()) as Array<{
    categoryId?: Types.ObjectId | string;
    name?: string;
    listingCount?: number;
    totalValue?: number;
  }>;

  return rows.map((row) => ({
    categoryId: String(row.categoryId ?? ""),
    name: String(row.name ?? "Uncategorized"),
    listingCount: asNumber(row.listingCount),
    totalValue: asNumber(row.totalValue),
  }));
};

const getListingSummary = async (
  match: Record<string, unknown>,
): Promise<ListingSummary> => {
  const rows = (await mongoose.connection
    .collection("listings")
    .aggregate([
      { $match: match },
      {
        $group: {
          _id: null,
          totalListings: { $sum: 1 },
          totalViews: { $sum: { $ifNull: ["$views", 0] } },
          activeListings: {
            $sum: { $cond: [{ $eq: ["$status", "approved"] }, 1, 0] },
          },
          pendingListings: {
            $sum: { $cond: [{ $eq: ["$status", "pending"] }, 1, 0] },
          },
          soldListings: {
            $sum: { $cond: [{ $eq: ["$status", "sold"] }, 1, 0] },
          },
          rejectedListings: {
            $sum: { $cond: [{ $eq: ["$status", "rejected"] }, 1, 0] },
          },
        },
      },
      {
        $project: {
          _id: 0,
          totalListings: 1,
          totalViews: 1,
          activeListings: 1,
          pendingListings: 1,
          soldListings: 1,
          rejectedListings: 1,
        },
      },
    ])
    .toArray()) as Array<Partial<ListingSummary>>;

  const row = rows[0];
  return {
    totalListings: asNumber(row?.totalListings),
    totalViews: asNumber(row?.totalViews),
    activeListings: asNumber(row?.activeListings),
    pendingListings: asNumber(row?.pendingListings),
    soldListings: asNumber(row?.soldListings),
    rejectedListings: asNumber(row?.rejectedListings),
  };
};

const getOrderSummary = async (
  match: Record<string, unknown>,
): Promise<OrderSummary> => {
  const rows = (await mongoose.connection
    .collection("orders")
    .aggregate([
      { $match: match },
      {
        $group: {
          _id: null,
          totalOrders: { $sum: 1 },
          paidOrders: {
            $sum: { $cond: [{ $eq: ["$paymentStatus", "paid"] }, 1, 0] },
          },
          totalRevenue: {
            $sum: {
              $cond: [{ $eq: ["$paymentStatus", "paid"] }, "$amount", 0],
            },
          },
          deliveredOrders: {
            $sum: { $cond: [{ $eq: ["$status", "delivered"] }, 1, 0] },
          },
          activeOrders: {
            $sum: {
              $cond: [
                {
                  $in: ["$status", ["pending", "confirmed", "shipped"]],
                },
                1,
                0,
              ],
            },
          },
          cancelledOrders: {
            $sum: {
              $cond: [
                { $in: ["$status", ["cancelled", "refunded"]] },
                1,
                0,
              ],
            },
          },
        },
      },
      {
        $project: {
          _id: 0,
          totalOrders: 1,
          paidOrders: 1,
          totalRevenue: 1,
          deliveredOrders: 1,
          activeOrders: 1,
          cancelledOrders: 1,
        },
      },
    ])
    .toArray()) as Array<Partial<OrderSummary>>;

  const row = rows[0];
  return {
    totalOrders: asNumber(row?.totalOrders),
    paidOrders: asNumber(row?.paidOrders),
    totalRevenue: asNumber(row?.totalRevenue),
    deliveredOrders: asNumber(row?.deliveredOrders),
    activeOrders: asNumber(row?.activeOrders),
    cancelledOrders: asNumber(row?.cancelledOrders),
  };
};

const getBuyerOrderSummary = async (
  buyerId: Types.ObjectId,
): Promise<BuyerOrderSummary> => {
  const rows = (await mongoose.connection
    .collection("orders")
    .aggregate([
      { $match: { buyerId } },
      {
        $group: {
          _id: null,
          totalOrders: { $sum: 1 },
          paidOrders: {
            $sum: { $cond: [{ $eq: ["$paymentStatus", "paid"] }, 1, 0] },
          },
          totalSpent: {
            $sum: {
              $cond: [{ $eq: ["$paymentStatus", "paid"] }, "$amount", 0],
            },
          },
          deliveredOrders: {
            $sum: { $cond: [{ $eq: ["$status", "delivered"] }, 1, 0] },
          },
          activeOrders: {
            $sum: {
              $cond: [
                {
                  $in: ["$status", ["pending", "confirmed", "shipped"]],
                },
                1,
                0,
              ],
            },
          },
          cancelledOrders: {
            $sum: {
              $cond: [
                { $in: ["$status", ["cancelled", "refunded"]] },
                1,
                0,
              ],
            },
          },
        },
      },
      {
        $project: {
          _id: 0,
          totalOrders: 1,
          paidOrders: 1,
          totalSpent: 1,
          deliveredOrders: 1,
          activeOrders: 1,
          cancelledOrders: 1,
        },
      },
    ])
    .toArray()) as Array<Partial<BuyerOrderSummary>>;

  const row = rows[0];
  return {
    totalOrders: asNumber(row?.totalOrders),
    paidOrders: asNumber(row?.paidOrders),
    totalSpent: asNumber(row?.totalSpent),
    deliveredOrders: asNumber(row?.deliveredOrders),
    activeOrders: asNumber(row?.activeOrders),
    cancelledOrders: asNumber(row?.cancelledOrders),
  };
};

const getWishlistCount = async (userId: Types.ObjectId): Promise<number> => {
  const rows = (await mongoose.connection
    .collection("users")
    .aggregate([
      { $match: { _id: userId } },
      {
        $project: {
          _id: 0,
          wishlistCount: { $size: { $ifNull: ["$wishlist", []] } },
        },
      },
    ])
    .toArray()) as Array<{ wishlistCount?: number }>;
  return asNumber(rows[0]?.wishlistCount);
};

const getReviewSummary = async (
  match: Record<string, unknown>,
): Promise<ReviewSummary> => {
  const rows = (await mongoose.connection
    .collection("reviews")
    .aggregate([
      { $match: match },
      {
        $group: {
          _id: null,
          totalReviews: { $sum: 1 },
          averageRating: { $avg: "$rating" },
        },
      },
      {
        $project: {
          _id: 0,
          totalReviews: 1,
          averageRating: 1,
        },
      },
    ])
    .toArray()) as Array<{
    totalReviews?: number;
    averageRating?: number | null;
  }>;

  const row = rows[0];
  return {
    totalReviews: asNumber(row?.totalReviews),
    averageRating: round2(asNumber(row?.averageRating)),
  };
};

const getUsersSummary = async (): Promise<UsersSummary> => {
  const rows = (await mongoose.connection
    .collection("users")
    .aggregate([
      {
        $group: {
          _id: null,
          totalUsers: { $sum: 1 },
          totalSellers: {
            $sum: { $cond: [{ $eq: ["$role", "seller"] }, 1, 0] },
          },
          totalBuyers: {
            $sum: { $cond: [{ $eq: ["$role", "user"] }, 1, 0] },
          },
          bannedUsers: {
            $sum: { $cond: [{ $eq: ["$isBanned", true] }, 1, 0] },
          },
        },
      },
      {
        $project: {
          _id: 0,
          totalUsers: 1,
          totalSellers: 1,
          totalBuyers: 1,
          bannedUsers: 1,
        },
      },
    ])
    .toArray()) as Array<Partial<UsersSummary>>;

  const row = rows[0];
  return {
    totalUsers: asNumber(row?.totalUsers),
    totalSellers: asNumber(row?.totalSellers),
    totalBuyers: asNumber(row?.totalBuyers),
    bannedUsers: asNumber(row?.bannedUsers),
  };
};

const getPaidPaymentsCount = async (): Promise<number> => {
  const rows = (await mongoose.connection
    .collection("payments")
    .aggregate([
      { $match: { status: "paid" } },
      { $group: { _id: null, count: { $sum: 1 } } },
      { $project: { _id: 0, count: 1 } },
    ])
    .toArray()) as Array<{ count?: number }>;
  return asNumber(rows[0]?.count);
};

const buildApplicationStatusDistribution = async (): Promise<
  Array<{ status: ApplicationStatusKey; count: number }>
> => {
  const rows = (await mongoose.connection
    .collection("sellerApplications")
    .aggregate([
      { $group: { _id: "$status", count: { $sum: 1 } } },
      { $project: { _id: 0, status: "$_id", count: 1 } },
    ])
    .toArray()) as Array<{ status?: string; count?: number }>;

  const counts = new Map<string, number>();
  for (const row of rows) {
    if (!row.status) continue;
    counts.set(row.status, asNumber(row.count));
  }

  return APPLICATION_STATUS_ORDER.map((status) => ({
    status,
    count: counts.get(status) ?? 0,
  }));
};

const buildApprovalTrends = async (points: MonthMeta[], start: Date) => {
  const rows = (await mongoose.connection
    .collection("sellerApplications")
    .aggregate([
      {
        $match: {
          status: { $in: ["approved", "rejected"] },
          reviewedAt: { $gte: start },
        },
      },
      {
        $group: {
          _id: {
            month: {
              $dateToString: { format: "%Y-%m", date: "$reviewedAt" },
            },
            status: "$status",
          },
          count: { $sum: 1 },
        },
      },
      {
        $project: {
          _id: 0,
          month: "$_id.month",
          status: "$_id.status",
          count: 1,
        },
      },
      { $sort: { month: 1 } },
    ])
    .toArray()) as Array<{ month?: string; status?: string; count?: number }>;

  const approved = new Map<string, number>();
  const rejected = new Map<string, number>();
  for (const row of rows) {
    if (!row.month) continue;
    if (row.status === "approved") {
      approved.set(row.month, asNumber(row.count));
    } else if (row.status === "rejected") {
      rejected.set(row.month, asNumber(row.count));
    }
  }

  return points.map((point) => ({
    ...point,
    approved: approved.get(point.month) ?? 0,
    rejected: rejected.get(point.month) ?? 0,
  }));
};

const getSellerPerformance = async (): Promise<SellerPerformanceRow[]> => {
  const rows = (await mongoose.connection
    .collection("users")
    .aggregate([
      { $match: { role: "seller" } },
      {
        $lookup: {
          from: "listings",
          let: { sellerId: "$_id" },
          pipeline: [
            { $match: { $expr: { $eq: ["$sellerId", "$$sellerId"] } } },
            {
              $group: {
                _id: null,
                totalListings: { $sum: 1 },
                activeListings: {
                  $sum: { $cond: [{ $eq: ["$status", "approved"] }, 1, 0] },
                },
              },
            },
          ],
          as: "listingStats",
        },
      },
      {
        $lookup: {
          from: "orders",
          let: { sellerId: "$_id" },
          pipeline: [
            { $match: { $expr: { $eq: ["$sellerId", "$$sellerId"] } } },
            {
              $group: {
                _id: null,
                totalOrders: { $sum: 1 },
                paidOrders: {
                  $sum: { $cond: [{ $eq: ["$paymentStatus", "paid"] }, 1, 0] },
                },
                totalRevenue: {
                  $sum: {
                    $cond: [
                      { $eq: ["$paymentStatus", "paid"] },
                      "$amount",
                      0,
                    ],
                  },
                },
              },
            },
          ],
          as: "orderStats",
        },
      },
      {
        $project: {
          _id: 0,
          sellerId: "$_id",
          name: {
            $ifNull: [
              "$name",
              { $ifNull: ["$businessName", "Unnamed seller"] },
            ],
          },
          email: { $ifNull: ["$email", ""] },
          totalListings: {
            $ifNull: [{ $arrayElemAt: ["$listingStats.totalListings", 0] }, 0],
          },
          activeListings: {
            $ifNull: [{ $arrayElemAt: ["$listingStats.activeListings", 0] }, 0],
          },
          totalOrders: {
            $ifNull: [{ $arrayElemAt: ["$orderStats.totalOrders", 0] }, 0],
          },
          paidOrders: {
            $ifNull: [{ $arrayElemAt: ["$orderStats.paidOrders", 0] }, 0],
          },
          totalRevenue: {
            $ifNull: [{ $arrayElemAt: ["$orderStats.totalRevenue", 0] }, 0],
          },
        },
      },
      { $sort: { totalRevenue: -1, totalOrders: -1, totalListings: -1 } },
      { $limit: 10 },
    ])
    .toArray()) as Array<{
    sellerId?: Types.ObjectId | string;
    name?: string;
    email?: string;
    totalListings?: number;
    activeListings?: number;
    totalOrders?: number;
    paidOrders?: number;
    totalRevenue?: number;
  }>;

  return rows.map((row) => ({
    sellerId: String(row.sellerId ?? ""),
    name: String(row.name ?? "Unnamed seller"),
    email: String(row.email ?? ""),
    totalListings: asNumber(row.totalListings),
    activeListings: asNumber(row.activeListings),
    totalOrders: asNumber(row.totalOrders),
    paidOrders: asNumber(row.paidOrders),
    totalRevenue: asNumber(row.totalRevenue),
  }));
};

export const getUserAnalytics = async (
  _req: Request,
  res: Response,
): Promise<void> => {
  const auth = res.locals.auth as AuthContext;
  const buyerId = new Types.ObjectId(auth.userId);
  const { points, start } = buildMonthWindow();

  const [
    orderSummary,
    wishlistCount,
    reviewSummary,
    monthlyOrders,
    orderStatusDistribution,
  ] = await Promise.all([
    getBuyerOrderSummary(buyerId),
    getWishlistCount(buyerId),
    getReviewSummary({ reviewerId: buyerId, isRemoved: { $ne: true } }),
    buildOrderTrend({ buyerId }, points, start),
    buildOrderStatusDistribution({ buyerId }),
  ]);

  res.status(200).json({
    success: true,
    data: {
      generatedAt: new Date().toISOString(),
      summary: {
        ...orderSummary,
        wishlistCount,
        totalReviews: reviewSummary.totalReviews,
        averageRating: reviewSummary.averageRating,
      },
      monthlyOrders,
      orderStatusDistribution,
    },
  });
};

export const getSellerAnalytics = async (
  _req: Request,
  res: Response,
): Promise<void> => {
  const auth = res.locals.auth as AuthContext;
  const sellerId = new Types.ObjectId(auth.userId);
  const { points, start } = buildMonthWindow();

  const [
    listingSummary,
    orderSummary,
    listingStatusDistribution,
    monthlyRevenue,
    monthlyOrders,
    popularCategories,
    orderStatusDistribution,
  ] = await Promise.all([
    getListingSummary({ sellerId }),
    getOrderSummary({ sellerId }),
    buildListingStatusDistribution({ sellerId }),
    buildRevenueTrend({ sellerId }, points, start),
    buildOrderTrend({ sellerId }, points, start),
    buildPopularCategories({ sellerId }),
    buildOrderStatusDistribution({ sellerId }),
  ]);

  const averageOrderValue =
    orderSummary.paidOrders > 0
      ? round2(orderSummary.totalRevenue / orderSummary.paidOrders)
      : 0;

  res.status(200).json({
    success: true,
    data: {
      generatedAt: new Date().toISOString(),
      summary: {
        ...listingSummary,
        ...orderSummary,
        averageOrderValue,
      },
      listingStatusDistribution,
      monthlyRevenue,
      monthlyOrders,
      popularCategories,
      orderStatusDistribution,
    },
  });
};

export const getAdminAnalytics = async (
  _req: Request,
  res: Response,
): Promise<void> => {
  const { points, start } = buildMonthWindow();

  const [
    usersSummary,
    listingSummary,
    orderSummary,
    reviewSummary,
    paidPayments,
    applicationStatusDistribution,
    approvalTrends,
    listingStatusDistribution,
    monthlyRevenue,
    monthlyOrders,
    popularCategories,
    sellerPerformance,
    orderStatusDistribution,
  ] = await Promise.all([
    getUsersSummary(),
    getListingSummary({}),
    getOrderSummary({}),
    getReviewSummary({ isRemoved: { $ne: true } }),
    getPaidPaymentsCount(),
    buildApplicationStatusDistribution(),
    buildApprovalTrends(points, start),
    buildListingStatusDistribution({}),
    buildRevenueTrend({}, points, start),
    buildOrderTrend({}, points, start),
    buildPopularCategories({}),
    getSellerPerformance(),
    buildOrderStatusDistribution({}),
  ]);

  const applicationCount = (status: ApplicationStatusKey): number =>
    applicationStatusDistribution.find((item) => item.status === status)
      ?.count ?? 0;
  const totalSellerApplications = applicationStatusDistribution.reduce(
    (total, item) => total + item.count,
    0,
  );
  const averageOrderValue =
    orderSummary.paidOrders > 0
      ? round2(orderSummary.totalRevenue / orderSummary.paidOrders)
      : 0;

  res.status(200).json({
    success: true,
    data: {
      generatedAt: new Date().toISOString(),
      summary: {
        ...usersSummary,
        ...listingSummary,
        ...orderSummary,
        totalReviews: reviewSummary.totalReviews,
        averageRating: reviewSummary.averageRating,
        paidPayments,
        totalSellerApplications,
        pendingSellerApplications: applicationCount("pending"),
        approvedSellerApplications: applicationCount("approved"),
        rejectedSellerApplications: applicationCount("rejected"),
        averageOrderValue,
      },
      listingStatusDistribution,
      orderStatusDistribution,
      monthlyRevenue,
      monthlyOrders,
      popularCategories,
      sellerPerformance,
      applicationStatusDistribution,
      approvalTrends,
    },
  });
};
