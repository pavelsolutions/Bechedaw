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
