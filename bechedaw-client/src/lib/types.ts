export type Listing = {
  _id: string;
  title: string;
  description: string;
  images?: string[];
  price: number;
  condition: string;
  location: string;
  categoryId?: string;
  sellerId?: string;
  status?: string;
  isFeatured?: boolean;
  views?: number;
  createdAt?: string;
  updatedAt?: string;
  seller?: { name?: string };
  rating?: number;
  reviewCount?: number;
};

export type Category = {
  _id: string;
  name: string;
  slug?: string;
  description?: string;
  image?: string;
  isActive?: boolean;
};

export type Order = {
  _id: string;
  listingId?: string;
  sellerId?: string;
  buyerId?: string;
  listingTitle?: string;
  listingImage?: string | null;
  amount?: number;
  status?: string;
  paymentStatus?: string;
  shippingAddress?: string;
  recipientName?: string;
  recipientPhone?: string;
  createdAt?: string;
};

export type OrderStatusHistoryItem = {
  status?: string;
  changedAt?: string;
  changedBy?: string;
  changedByRole?: string;
  changedByName?: string | null;
  note?: string;
};

export type OrderPaymentAttempt = {
  attemptId?: string;
  transactionId?: string;
  status?: string;
  amount?: number;
  currency?: string;
  method?: string;
  paidAt?: string | null;
  createdAt?: string;
};

export type OrderDetail = Order & {
  cancellationReason?: string;
  statusHistory?: OrderStatusHistoryItem[];
  listing?: {
    _id?: string;
    title?: string;
    description?: string;
    images?: string[];
    price?: number;
    condition?: string;
    location?: string;
    categoryId?: string;
    categoryName?: string | null;
    status?: string;
  } | null;
  seller?: {
    _id?: string;
    name?: string;
    businessName?: string;
    email?: string;
  } | null;
  buyer?: {
    _id?: string;
    name?: string;
    email?: string;
  } | null;
  payment?: {
    _id?: string;
    orderId?: string;
    status?: string;
    amount?: number;
    currency?: string;
    paidAt?: string | null;
    transactionId?: string | null;
    method?: string | null;
    attempts?: OrderPaymentAttempt[];
    createdAt?: string;
    updatedAt?: string;
  } | null;
  review?: {
    _id?: string;
    rating?: number;
    comment?: string;
    createdAt?: string;
    isRemoved?: boolean;
  } | null;
  receiptAvailable?: boolean;
  receiptNumber?: string;
};

export type Review = {
  _id?: string;
  orderId?: string;
  listingId?: string;
  sellerId?: string;
  reviewerId?: string;
  rating?: number;
  comment?: string;
  isRemoved?: boolean;
  reviewerName?: string;
  createdAt?: string;
};

export type Payment = {
  _id: string;
  orderId?: string;
  amount?: number;
  status?: string;
  currency?: string;
  paymentAttempts?: Array<{
    method?: string;
    status?: string;
  }>;
  createdAt?: string;
  updatedAt?: string;
};

export type SellerApplication = {
  _id?: string;
  userId?: string;
  businessName?: string;
  businessDescription?: string;
  nidOrDocument?: string;
  status?: string;
  reviewNote?: string;
  createdAt?: string;
};

export type AdminUser = {
  _id: string;
  name?: string;
  email?: string;
  role?: string;
  sellerStatus?: string;
  isBanned?: boolean;
  createdAt?: string;
};

export type ListingStatusPoint = {
  status: string;
  count: number;
};

export type OrderStatusPoint = {
  status: string;
  count: number;
};

export type MonthlyRevenuePoint = {
  month: string;
  label: string;
  revenue: number;
  paidOrders: number;
};

export type MonthlyOrderPoint = {
  month: string;
  label: string;
  orders: number;
  paidOrders: number;
  revenue: number;
};

export type PopularCategory = {
  categoryId: string;
  name: string;
  listingCount: number;
  totalValue: number;
};

export type SellerPerformance = {
  sellerId: string;
  name: string;
  email: string;
  totalListings: number;
  activeListings: number;
  totalOrders: number;
  paidOrders: number;
  totalRevenue: number;
};

export type ApplicationTrendPoint = {
  month: string;
  label: string;
  approved: number;
  rejected: number;
};

export type UserAnalytics = {
  generatedAt: string;
  summary: {
    totalOrders: number;
    paidOrders: number;
    totalSpent: number;
    deliveredOrders: number;
    activeOrders: number;
    cancelledOrders: number;
    wishlistCount: number;
    totalReviews: number;
    averageRating: number;
  };
  monthlyOrders: MonthlyOrderPoint[];
  orderStatusDistribution: OrderStatusPoint[];
};

export type SellerAnalytics = {
  generatedAt: string;
  summary: {
    totalListings: number;
    totalViews: number;
    activeListings: number;
    pendingListings: number;
    soldListings: number;
    rejectedListings: number;
    totalOrders: number;
    paidOrders: number;
    totalRevenue: number;
    deliveredOrders: number;
    activeOrders: number;
    cancelledOrders: number;
    averageOrderValue: number;
  };
  listingStatusDistribution: ListingStatusPoint[];
  monthlyRevenue: MonthlyRevenuePoint[];
  monthlyOrders: MonthlyOrderPoint[];
  popularCategories: PopularCategory[];
  orderStatusDistribution: OrderStatusPoint[];
};

export type AdminAnalytics = {
  generatedAt: string;
  summary: {
    totalUsers: number;
    totalSellers: number;
    totalBuyers: number;
    bannedUsers: number;
    totalListings: number;
    totalViews: number;
    activeListings: number;
    pendingListings: number;
    soldListings: number;
    rejectedListings: number;
    totalOrders: number;
    paidOrders: number;
    totalRevenue: number;
    deliveredOrders: number;
    activeOrders: number;
    cancelledOrders: number;
    totalReviews: number;
    averageRating: number;
    paidPayments: number;
    totalSellerApplications: number;
    pendingSellerApplications: number;
    approvedSellerApplications: number;
    rejectedSellerApplications: number;
    averageOrderValue: number;
  };
  listingStatusDistribution: ListingStatusPoint[];
  orderStatusDistribution: OrderStatusPoint[];
  monthlyRevenue: MonthlyRevenuePoint[];
  monthlyOrders: MonthlyOrderPoint[];
  popularCategories: PopularCategory[];
  sellerPerformance: SellerPerformance[];
  applicationStatusDistribution: Array<{ status: string; count: number }>;
  approvalTrends: ApplicationTrendPoint[];
};
