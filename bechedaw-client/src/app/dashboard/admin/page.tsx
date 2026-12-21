"use client";

import { FormEvent, Suspense, useCallback, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import {
  ClipboardList,
  Package,
  ShoppingBag,
  Store,
  Users,
  Wallet,
} from "lucide-react";
import { useSession } from "@/lib/auth-client";
import { apiJson } from "@/lib/api-client";
import { formatDate, formatTaka } from "@/lib/format";
import type {
  AdminAnalytics,
  AdminUser,
  Category,
  Listing,
  Order,
  Payment,
  Review,
  SellerApplication,
} from "@/lib/types";
import {
  DashboardLoading,
  DashboardShell,
  EmptyState,
  SectionCard,
  SignInPrompt,
  StatCard,
  StatusPill,
  UnauthorizedPanel,
  type DashboardTab,
} from "@/components/marketplace/dashboard-ui";
import { OrdersPanel } from "@/components/marketplace/orders-panel";
import {
  ApprovalTrendsCard,
  ListingStatusCard,
  OrderStatusCard,
  OrderTrendCard,
  PopularCategoriesCard,
  RevenueTrendCard,
  SellerPerformanceCard,
} from "@/components/marketplace/analytics-charts";
import { ConfirmDialog } from "@/components/marketplace/confirm-dialog";
import { ProfileForm } from "@/components/marketplace/profile-form";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { toast } from "@/components/ui/toast";

type ConfirmRequest = {
  title: string;
  description: string;
  confirmLabel?: string;
  destructive?: boolean;
  onConfirm: () => void | Promise<void>;
};

type SessionUser = {
  id?: string;
  name?: string;
  role?: string;
  sellerStatus?: string | null;
};

const TABS = [
  ["overview", "Overview"],
  ["users", "Users"],
  ["applications", "Seller applications"],
  ["listings", "Listings"],
  ["categories", "Categories"],
  ["orders", "Orders"],
  ["payments", "Payments"],
  ["reviews", "Reviews"],
  ["reports", "Reports"],
  ["profile", "Profile"],
] as const satisfies readonly DashboardTab[];

function LoadingRows() {
  return (
    <div className="flex flex-col gap-3">
      {[1, 2, 3].map((item) => (
        <div key={item} className="skeleton h-12 rounded-lg" />
      ))}
    </div>
  );
}

function CategoryThumbnail({
  name,
  image,
}: {
  name: string;
  image?: string;
}) {
  return (
    <div className="flex size-11 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-muted">
      {image ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={image} alt="" className="size-full object-cover" />
      ) : (
        <span className="text-sm font-extrabold text-primary">
          {name.charAt(0)}
        </span>
      )}
    </div>
  );
}

function AdminDashboardContent() {
  const searchParams = useSearchParams();
  const requestedTab = searchParams.get("tab") || "overview";
  const activeTab = TABS.some(([id]) => id === requestedTab)
    ? requestedTab
    : "overview";
  const heading = TABS.find(([id]) => id === activeTab)?.[1] || "Overview";

  const { data: session, isPending, refetch } = useSession();
  const user = session?.user as SessionUser | undefined;
  const userId = user?.id;
  const role = user?.role;

  const [overview, setOverview] = useState<AdminAnalytics | null>(null);
  const [overviewLoaded, setOverviewLoaded] = useState(false);

  const [users, setUsers] = useState<AdminUser[] | null>(null);
  const [usersLoaded, setUsersLoaded] = useState(false);
  const [usersQuery, setUsersQuery] = useState("");
  const [usersSearchInput, setUsersSearchInput] = useState("");

  const [applications, setApplications] = useState<SellerApplication[] | null>(
    null,
  );
  const [appUsers, setAppUsers] = useState<AdminUser[] | null>(null);
  const [applicationsLoaded, setApplicationsLoaded] = useState(false);

  const [listingsData, setListingsData] = useState<Listing[] | null>(null);
  const [listingsLoaded, setListingsLoaded] = useState(false);

  const [categories, setCategories] = useState<Category[] | null>(null);
  const [categoriesLoaded, setCategoriesLoaded] = useState(false);

  const [orders, setOrders] = useState<Order[] | null>(null);
  const [ordersLoaded, setOrdersLoaded] = useState(false);

  const [payments, setPayments] = useState<Payment[] | null>(null);
  const [paymentOrders, setPaymentOrders] = useState<Order[] | null>(null);
  const [paymentsLoaded, setPaymentsLoaded] = useState(false);

  const [reviews, setReviews] = useState<Review[] | null>(null);
  const [reviewsLoaded, setReviewsLoaded] = useState(false);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [reloadToken, setReloadToken] = useState(0);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [categoryBusy, setCategoryBusy] = useState(false);
  const [newCategoryName, setNewCategoryName] = useState("");
  const [newCategoryDescription, setNewCategoryDescription] = useState("");
  const [newCategoryImage, setNewCategoryImage] = useState("");
  const [editingCategory, setEditingCategory] = useState<Category | null>(null);
  const [categoryEditName, setCategoryEditName] = useState("");
  const [categoryEditDescription, setCategoryEditDescription] = useState("");
  const [categoryEditImage, setCategoryEditImage] = useState("");
  const [categoryEditBusy, setCategoryEditBusy] = useState(false);
  const [confirmRequest, setConfirmRequest] = useState<ConfirmRequest | null>(
    null,
  );
  const [confirmBusy, setConfirmBusy] = useState(false);

  const clearFeedback = () => {
    setError("");
    setNotice("");
  };

  const requestConfirm = (request: ConfirmRequest) => {
    setConfirmRequest(request);
  };

  const handleConfirm = async () => {
    if (!confirmRequest || confirmBusy) return;
    setConfirmBusy(true);
    try {
      await confirmRequest.onConfirm();
    } catch {
      toast.add({
        title: "Action not completed",
        description: "Something went wrong. Please try again.",
        type: "error",
      });
    } finally {
      setConfirmBusy(false);
      setConfirmRequest(null);
    }
  };

  useEffect(() => {
    setError("");
    setNotice("");
  }, [activeTab]);

  useEffect(() => {
    if (!userId || role !== "admin") return;
    if (activeTab === "reports" || activeTab === "profile") return;
    if (activeTab === "overview" && overviewLoaded) return;
    if (activeTab === "users" && usersLoaded) return;
    if (activeTab === "applications" && applicationsLoaded) return;
    if (activeTab === "listings" && listingsLoaded) return;
    if (activeTab === "categories" && categoriesLoaded) return;
    if (activeTab === "orders" && ordersLoaded) return;
    if (activeTab === "payments" && paymentsLoaded) return;
    if (activeTab === "reviews" && reviewsLoaded) return;

    let cancelled = false;
    const run = async () => {
      setLoading(true);
      let message = "";

      if (activeTab === "overview") {
        const analyticsResult = await apiJson<AdminAnalytics>("/analytics/admin");
        if (cancelled) return;
        if (analyticsResult.ok && analyticsResult.data) {
          setOverview(analyticsResult.data);
          setOverviewLoaded(true);
        } else {
          message = analyticsResult.error || "Could not load the overview.";
        }
      } else if (activeTab === "users") {
        const query = usersQuery
          ? `?search=${encodeURIComponent(usersQuery)}`
          : "";
        const result = await apiJson<AdminUser[]>(`/admin/users${query}`);
        if (cancelled) return;
        if (result.ok && Array.isArray(result.data)) {
          setUsers(result.data);
          setUsersLoaded(true);
        } else {
          message = result.error || "Could not load users.";
        }
      } else if (activeTab === "applications") {
        const [applicationsResult, usersResult] = await Promise.all([
          apiJson<SellerApplication[]>("/admin/seller-applications"),
          apiJson<AdminUser[]>("/admin/users"),
        ]);
        if (cancelled) return;
        if (
          applicationsResult.ok &&
          Array.isArray(applicationsResult.data) &&
          usersResult.ok &&
          Array.isArray(usersResult.data)
        ) {
          setApplications(applicationsResult.data);
          setAppUsers(usersResult.data);
          setApplicationsLoaded(true);
        } else {
          message =
            applicationsResult.error ||
            usersResult.error ||
            "Could not load seller applications.";
        }
      } else if (activeTab === "listings") {
        const [listingsResult, categoriesResult] = await Promise.all([
          apiJson<Listing[]>("/admin/listings/pending"),
          apiJson<Category[]>("/categories"),
        ]);
        if (cancelled) return;
        if (
          listingsResult.ok &&
          Array.isArray(listingsResult.data) &&
          (categoriesResult.ok || categoriesLoaded)
        ) {
          if (
            categoriesResult.ok &&
            Array.isArray(categoriesResult.data) &&
            !categoriesLoaded
          ) {
            setCategories(categoriesResult.data);
            setCategoriesLoaded(true);
          }
          setListingsData(listingsResult.data);
          setListingsLoaded(true);
        } else {
          message =
            listingsResult.error ||
            categoriesResult.error ||
            "Could not load listings.";
        }
      } else if (activeTab === "categories") {
        const result = await apiJson<Category[]>("/categories");
        if (cancelled) return;
        if (result.ok && Array.isArray(result.data)) {
          setCategories(result.data);
          setCategoriesLoaded(true);
        } else {
          message = result.error || "Could not load categories.";
        }
      } else if (activeTab === "orders") {
        const result = await apiJson<Order[]>("/admin/orders");
        if (cancelled) return;
        if (result.ok && Array.isArray(result.data)) {
          setOrders(result.data);
          setOrdersLoaded(true);
        } else {
          message = result.error || "Could not load orders.";
        }
      } else if (activeTab === "payments") {
        const [paymentsResult, ordersResult] = await Promise.all([
          apiJson<Payment[]>("/admin/payments"),
          apiJson<Order[]>("/admin/orders"),
        ]);
        if (cancelled) return;
        if (
          paymentsResult.ok &&
          Array.isArray(paymentsResult.data) &&
          ordersResult.ok &&
          Array.isArray(ordersResult.data)
        ) {
          setPayments(paymentsResult.data);
          setPaymentOrders(ordersResult.data);
          setPaymentsLoaded(true);
        } else {
          message =
            paymentsResult.error ||
            ordersResult.error ||
            "Could not load payments.";
        }
      } else if (activeTab === "reviews") {
        const result = await apiJson<Review[]>("/admin/reviews");
        if (cancelled) return;
        if (result.ok && Array.isArray(result.data)) {
          setReviews(result.data);
          setReviewsLoaded(true);
        } else {
          message = result.error || "Could not load reviews.";
        }
      }

      if (cancelled) return;
      if (message) setError(message);
      setLoading(false);
    };
    void run();
    return () => {
      cancelled = true;
    };
  }, [
    userId,
    role,
    activeTab,
    reloadToken,
    usersQuery,
    overviewLoaded,
    usersLoaded,
    applicationsLoaded,
    listingsLoaded,
    categoriesLoaded,
    ordersLoaded,
    paymentsLoaded,
    reviewsLoaded,
  ]);

  const refreshOrders = useCallback(async () => {
    const result = await apiJson<Order[]>("/admin/orders");
    if (result.ok && Array.isArray(result.data)) {
      setOrders(result.data);
    } else {
      const message = result.error || "Could not refresh orders.";
      setError(message);
      toast.add({
        title: "Orders not refreshed",
        description: message,
        type: "error",
      });
    }
  }, []);

  const submitUserSearch = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    clearFeedback();
    setUsersLoaded(false);
    setUsersQuery(usersSearchInput.trim());
    setReloadToken((token) => token + 1);
  };

  const applyBan = async (account: AdminUser, nextBanned: boolean) => {
    clearFeedback();
    setBusyId(account._id);
    const result = await apiJson(`/admin/users/${account._id}`, {
      method: "PATCH",
      body: JSON.stringify({ isBanned: nextBanned }),
    });
    setBusyId(null);
    if (!result.ok) {
      const message =
        result.error ||
        `User could not be ${nextBanned ? "banned" : "unbanned"}.`;
      setError(message);
      toast.add({
        title: `Could not ${nextBanned ? "ban" : "unban"} user`,
        description: message,
        type: "error",
      });
      return;
    }
    setUsers((current) =>
      current
        ? current.map((item) =>
            item._id === account._id
              ? { ...item, isBanned: nextBanned }
              : item,
          )
        : current,
    );
    setNotice(nextBanned ? "User banned." : "User unbanned.");
    toast.add({
      title: nextBanned ? "User banned" : "User unbanned",
      description: `${account.name || account.email || "This user"} was ${nextBanned ? "banned" : "unbanned"}.`,
      type: "success",
    });
  };

  const toggleBan = (account: AdminUser) => {
    const nextBanned = !account.isBanned;
    const action = nextBanned ? "Ban" : "Unban";
    const label = account.name || account.email || "this user";
    requestConfirm({
      title: `${action} user?`,
      description: nextBanned
        ? `${label} will no longer be able to sign in or use the marketplace.`
        : `${label} will be able to sign in and use the marketplace again.`,
      confirmLabel: action,
      destructive: nextBanned,
      onConfirm: () => applyBan(account, nextBanned),
    });
  };

  const applyApplicationDecision = async (
    application: SellerApplication,
    status: "approved" | "rejected",
  ) => {
    if (!application._id) return;
    clearFeedback();
    setBusyId(application._id);
    const result = await apiJson(
      `/admin/seller-applications/${application._id}`,
      {
        method: "PATCH",
        body: JSON.stringify({ status }),
      },
    );
    setBusyId(null);
    if (!result.ok) {
      const message = result.error || "Application could not be updated.";
      setError(message);
      toast.add({
        title: "Application not updated",
        description: message,
        type: "error",
      });
      return;
    }
    setApplications((current) =>
      current
        ? current.map((item) =>
            item._id === application._id ? { ...item, status } : item,
          )
        : current,
    );
    if (application.userId) {
      setAppUsers((current) =>
        current
          ? current.map((account) =>
              account._id === application.userId
                ? {
                    ...account,
                    ...(status === "approved"
                      ? { role: "seller", sellerStatus: "approved" }
                      : { sellerStatus: "rejected" }),
                  }
                : account,
            )
          : current,
      );
    }
    setUsersLoaded(false);
    setOverviewLoaded(false);
    setNotice(
      status === "approved"
        ? "Application approved."
        : "Application rejected.",
    );
    toast.add({
      title: "Application updated",
      description: `${application.businessName || "Seller application"} was ${status}.`,
      type: "success",
    });
  };

  const decideApplication = (
    application: SellerApplication,
    status: "approved" | "rejected",
  ) => {
    if (!application._id) return;
    const approvedStatus = status === "approved";
    const verb = approvedStatus ? "Approve" : "Reject";
    const businessName = application.businessName || "this application";
    requestConfirm({
      title: `${verb} seller application?`,
      description: approvedStatus
        ? `Approve ${businessName}? The applicant will become an approved seller and be able to create listings.`
        : `Reject ${businessName}? The applicant will not be able to create listings.`,
      confirmLabel: verb,
      destructive: !approvedStatus,
      onConfirm: () => applyApplicationDecision(application, status),
    });
  };

  const applyListingDecision = async (
    listing: Listing,
    status: "approved" | "rejected",
  ) => {
    clearFeedback();
    setBusyId(listing._id);
    const result = await apiJson(`/admin/listings/${listing._id}/status`, {
      method: "PATCH",
      body: JSON.stringify({ status }),
    });
    setBusyId(null);
    if (!result.ok) {
      const message = result.error || "Listing could not be moderated.";
      setError(message);
      toast.add({
        title: "Listing not updated",
        description: message,
        type: "error",
      });
      return;
    }

    setListingsData((current) =>
      current ? current.filter((item) => item._id !== listing._id) : current,
    );
    setOverviewLoaded(false);
    setNotice(
      status === "approved" ? "Listing approved." : "Listing rejected.",
    );
    toast.add({
      title: status === "approved" ? "Listing approved" : "Listing rejected",
      description: `"${listing.title}" was ${status}.`,
      type: "success",
    });
  };

  const decideListing = (listing: Listing, status: "approved" | "rejected") => {
    const approvedStatus = status === "approved";
    const verb = approvedStatus ? "Approve" : "Reject";
    requestConfirm({
      title: `${verb} listing?`,
      description: approvedStatus
        ? `Approve "${listing.title}"? It will become visible in the public catalog.`
        : `Reject "${listing.title}"? It will not be published in the public catalog.`,
      confirmLabel: verb,
      destructive: !approvedStatus,
      onConfirm: () => applyListingDecision(listing, status),
    });
  };

  const refreshPendingListings = () => {
    clearFeedback();
    setListingsLoaded(false);
    setReloadToken((token) => token + 1);
  };

  const addCategory = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const name = newCategoryName.trim();
    if (name.length < 2) {
      setError("Category name must be at least 2 characters.");
      setNotice("");
      toast.add({
        title: "Category name too short",
        description: "Category name must be at least 2 characters.",
        type: "warning",
      });
      return;
    }
    clearFeedback();
    setCategoryBusy(true);
    const description = newCategoryDescription.trim();
    const image = newCategoryImage.trim();
    const result = await apiJson<Category>("/categories", {
      method: "POST",
      body: JSON.stringify({
        name,
        ...(description ? { description } : {}),
        ...(image ? { image } : {}),
      }),
    });
    setCategoryBusy(false);
    if (!result.ok) {
      const message = result.error || "Category could not be added.";
      setError(message);
      toast.add({
        title: "Category not added",
        description: message,
        type: "error",
      });
      return;
    }
    const created = result.data;
    if (created?._id) {
      setCategories((current) =>
        [...(current ?? []), { ...created, isActive: true }].sort((a, b) =>
          a.name.localeCompare(b.name),
        ),
      );
    }
    setNewCategoryName("");
    setNewCategoryDescription("");
    setNewCategoryImage("");
    setListingsLoaded(false);
    setNotice("Category added.");
    toast.add({
      title: "Category added",
      description: `"${name}" is now available.`,
      type: "success",
    });
  };

  const toggleCategory = async (category: Category) => {
    clearFeedback();
    setCategoryBusy(true);
    const result = await apiJson(`/categories/${category._id}`, {
      method: "PATCH",
      body: JSON.stringify({ isActive: !category.isActive }),
    });
    setCategoryBusy(false);
    if (!result.ok) {
      const message = result.error || "Category could not be updated.";
      setError(message);
      toast.add({
        title: "Category not updated",
        description: message,
        type: "error",
      });
      return;
    }
    setCategories((current) =>
      current
        ? current.map((item) =>
            item._id === category._id
              ? { ...item, isActive: !category.isActive }
              : item,
          )
        : current,
    );
    setListingsLoaded(false);
    setNotice("Category updated.");
    toast.add({
      title: "Category updated",
      description: `"${category.name}" is now ${category.isActive ? "inactive" : "active"}.`,
      type: "success",
    });
  };

  const openCategoryEditor = (category: Category) => {
    clearFeedback();
    setEditingCategory(category);
    setCategoryEditName(category.name);
    setCategoryEditDescription(category.description ?? "");
    setCategoryEditImage(category.image ?? "");
  };

  const closeCategoryEditor = () => {
    if (categoryEditBusy) return;
    setEditingCategory(null);
  };

  const saveCategory = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!editingCategory) return;
    const name = categoryEditName.trim();
    if (name.length < 2) {
      toast.add({
        title: "Category name too short",
        description: "Category name must be at least 2 characters.",
        type: "warning",
      });
      return;
    }
    const description = categoryEditDescription.trim();
    const image = categoryEditImage.trim();
    clearFeedback();
    setCategoryEditBusy(true);
    const result = await apiJson(`/categories/${editingCategory._id}`, {
      method: "PATCH",
      body: JSON.stringify({ name, description, image }),
    });
    setCategoryEditBusy(false);
    if (!result.ok) {
      const message = result.error || "Category could not be updated.";
      setError(message);
      toast.add({
        title: "Category not updated",
        description: message,
        type: "error",
      });
      return;
    }
    setCategories((current) =>
      current
        ? current
            .map((item) =>
              item._id === editingCategory._id
                ? { ...item, name, description, image }
                : item,
            )
            .sort((a, b) => a.name.localeCompare(b.name))
        : current,
    );
    setListingsLoaded(false);
    setEditingCategory(null);
    setNotice("Category updated.");
    toast.add({
      title: "Category updated",
      description: `"${name}" was updated.`,
      type: "success",
    });
  };

  const applyDeleteCategory = async (category: Category) => {
    clearFeedback();
    setCategoryBusy(true);
    const result = await apiJson(`/categories/${category._id}`, {
      method: "DELETE",
    });
    setCategoryBusy(false);
    if (!result.ok) {
      const message = result.error || "Category could not be deleted.";
      setError(message);
      toast.add({
        title: "Category not deleted",
        description: message,
        type: "error",
      });
      return;
    }
    setCategories((current) =>
      current
        ? current.filter((item) => item._id !== category._id)
        : current,
    );
    setListingsLoaded(false);
    setNotice("Category deleted.");
    toast.add({
      title: "Category deleted",
      description: `"${category.name}" was removed.`,
      type: "success",
    });
  };

  const deleteCategory = (category: Category) => {
    requestConfirm({
      title: "Delete category?",
      description: `Delete "${category.name}"? Categories with listings cannot be deleted.`,
      confirmLabel: "Delete",
      destructive: true,
      onConfirm: () => applyDeleteCategory(category),
    });
  };

  const applyRefundPayment = async (payment: Payment) => {
    if (!payment.orderId) return;
    clearFeedback();
    setBusyId(payment._id);
    const orderId = payment.orderId;
    const result = await apiJson(`/orders/${orderId}/status`, {
      method: "PATCH",
      body: JSON.stringify({ status: "refunded" }),
    });
    setBusyId(null);
    if (!result.ok) {
      const message = result.error || "Order could not be refunded.";
      setError(message);
      toast.add({
        title: "Refund not processed",
        description: message,
        type: "error",
      });
      return;
    }
    setPaymentOrders((current) =>
      current
        ? current.map((order) =>
            order._id === orderId
              ? { ...order, status: "refunded", paymentStatus: "refunded" }
              : order,
          )
        : current,
    );
    setOverviewLoaded(false);
    setNotice("Order refunded.");
    toast.add({
      title: "Order refunded",
      description: `Refund processed for order ${orderId.slice(-6)}.`,
      type: "success",
    });
  };

  const refundPayment = (payment: Payment) => {
    if (!payment.orderId) {
      setError("This payment has no linked order.");
      toast.add({
        title: "Refund unavailable",
        description: "This payment has no linked order.",
        type: "warning",
      });
      return;
    }
    const orderId = payment.orderId;
    requestConfirm({
      title: "Refund order?",
      description: `Refund order ${orderId.slice(-6)} for ${formatTaka(payment.amount)}? This cannot be undone.`,
      confirmLabel: "Refund",
      destructive: true,
      onConfirm: () => applyRefundPayment(payment),
    });
  };

  const applyRemoveReview = async (review: Review) => {
    if (!review._id) return;
    clearFeedback();
    setBusyId(review._id);
    const result = await apiJson(`/admin/reviews/${review._id}/remove`, {
      method: "PATCH",
      body: JSON.stringify({}),
    });
    setBusyId(null);
    if (!result.ok) {
      const message = result.error || "Review could not be removed.";
      setError(message);
      toast.add({
        title: "Review not removed",
        description: message,
        type: "error",
      });
      return;
    }
    setReviews((current) =>
      current
        ? current.map((item) =>
            item._id === review._id ? { ...item, isRemoved: true } : item,
          )
        : current,
    );
    setNotice("Review removed.");
    toast.add({
      title: "Review removed",
      description: "The review is no longer visible publicly.",
      type: "success",
    });
  };

  const removeReview = (review: Review) => {
    if (!review._id) return;
    requestConfirm({
      title: "Remove review?",
      description:
        "Remove this review? It will no longer be visible publicly.",
      confirmLabel: "Remove",
      destructive: true,
      onConfirm: () => applyRemoveReview(review),
    });
  };

  const categoryNames = useMemo(() => {
    const map = new Map<string, string>();
    for (const category of categories ?? []) {
      map.set(String(category._id), category.name);
    }
    return map;
  }, [categories]);

  const appUserNames = useMemo(() => {
    const map = new Map<string, string>();
    for (const account of appUsers ?? []) {
      map.set(String(account._id), account.name || account.email || "");
    }
    return map;
  }, [appUsers]);

  if (isPending) return <DashboardLoading />;
  if (!session || !user) return <SignInPrompt />;
  if (role !== "admin") return <UnauthorizedPanel />;

  const tabLoaded =
    activeTab === "overview"
      ? overviewLoaded
      : activeTab === "users"
        ? usersLoaded
        : activeTab === "applications"
          ? applicationsLoaded
          : activeTab === "listings"
            ? listingsLoaded
            : activeTab === "categories"
              ? categoriesLoaded
              : activeTab === "orders"
                ? ordersLoaded
                : activeTab === "payments"
                  ? paymentsLoaded
                  : activeTab === "reviews"
                    ? reviewsLoaded
                    : true;
  const showLoading =
    activeTab !== "reports" &&
    activeTab !== "profile" &&
    (loading || (!tabLoaded && !error));

  const userRows = users ?? [];
  const applicationRows = applications ?? [];
  const listingRows = listingsData ?? [];
  const categoryRows = categories ?? [];
  const orderRows = orders ?? [];
  const paymentRows = payments ?? [];
  const reviewRows = reviews ?? [];

  return (
    <DashboardShell
      name={user.name}
      role="admin"
      tabs={TABS}
      activeTab={activeTab}
      heading={heading}
    >
      {error ? (
        <div
          role="alert"
          className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-lg bg-destructive/10 px-3 py-2 text-sm text-destructive"
        >
          <span>{error}</span>
          <button
            type="button"
            onClick={() => {
              setError("");
              setReloadToken((token) => token + 1);
            }}
            className="font-bold underline"
          >
            Try again
          </button>
        </div>
      ) : null}
      {notice ? (
        <p
          role="status"
          className="mb-4 rounded-lg bg-secondary px-3 py-2 text-sm text-primary"
        >
          {notice}
        </p>
      ) : null}

      <div className="flex flex-col gap-5">
        {activeTab === "overview" ? (
          showLoading ? (
            <LoadingRows />
          ) : overview ? (
            <>
              <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                <StatCard
                  label="Total users"
                  value={overview.summary.totalUsers}
                  icon={Users}
                />
                <StatCard
                  label="Sellers"
                  value={overview.summary.totalSellers}
                  icon={Store}
                />
                <StatCard
                  label="Listings"
                  value={overview.summary.totalListings}
                  icon={Package}
                />
                <StatCard
                  label="Orders"
                  value={overview.summary.totalOrders}
                  icon={ShoppingBag}
                />
                <StatCard
                  label="Revenue"
                  value={formatTaka(overview.summary.totalRevenue)}
                  icon={Wallet}
                />
                <StatCard
                  label="Pending applications"
                  value={overview.summary.pendingSellerApplications}
                  icon={ClipboardList}
                />
              </div>
              <div className="grid gap-5 xl:grid-cols-2">
                <RevenueTrendCard
                  data={overview.monthlyRevenue}
                  title="Platform monthly revenue trend"
                />
                <OrderTrendCard data={overview.monthlyOrders} />
                <ListingStatusCard
                  data={overview.listingStatusDistribution}
                  title="Listing status distribution"
                />
                <OrderStatusCard
                  data={overview.orderStatusDistribution}
                  title="Order status distribution"
                />
                <PopularCategoriesCard data={overview.popularCategories} />
                <ApprovalTrendsCard data={overview.approvalTrends} />
              </div>
              <SellerPerformanceCard rows={overview.sellerPerformance} />
              <SectionCard title="Platform summary">
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                  {(
                    [
                      ["Active listings", overview.summary.activeListings],
                      ["Pending listings", overview.summary.pendingListings],
                      ["Sold listings", overview.summary.soldListings],
                      ["Total listing views", overview.summary.totalViews],
                      ["Paid orders", overview.summary.paidOrders],
                      ["Delivered orders", overview.summary.deliveredOrders],
                      [
                        "Average order value",
                        formatTaka(overview.summary.averageOrderValue),
                      ],
                      [
                        "Average rating",
                        `${overview.summary.averageRating} / 5`,
                      ],
                      ["Total reviews", overview.summary.totalReviews],
                      ["Paid payments", overview.summary.paidPayments],
                      [
                        "Approved applications",
                        overview.summary.approvedSellerApplications,
                      ],
                      [
                        "Rejected applications",
                        overview.summary.rejectedSellerApplications,
                      ],
                    ] as Array<[string, string | number]>
                  ).map(([label, value]) => (
                    <div
                      key={label}
                      className="rounded-lg bg-muted/60 px-4 py-3"
                    >
                      <p className="text-[11px] font-bold uppercase tracking-wide text-muted-foreground">
                        {label}
                      </p>
                      <p className="mt-1 text-lg font-extrabold">{value}</p>
                    </div>
                  ))}
                </div>
              </SectionCard>
            </>
          ) : (
            <EmptyState text="Overview couldn't be loaded." />
          )
        ) : null}

        {activeTab === "users" ? (
          <SectionCard
            title="All users"
            action={
              <form onSubmit={submitUserSearch} className="flex items-center gap-2">
                <input
                  aria-label="Search users"
                  className="field w-44 py-2 text-sm"
                  placeholder="Search users..."
                  value={usersSearchInput}
                  onChange={(event) => setUsersSearchInput(event.target.value)}
                />
                <button
                  type="submit"
                  className="btn-primary shrink-0 px-4 py-2 text-xs"
                >
                  Search
                </button>
              </form>
            }
          >
            {showLoading ? (
              <LoadingRows />
            ) : userRows.length ? (
              <div className="flex flex-col">
                {userRows.map((account) => (
                  <div
                    key={account._id}
                    className="flex flex-wrap items-center justify-between gap-3 border-b border-border py-3 first:pt-0 last:border-b-0 last:pb-0"
                  >
                    <div className="min-w-0">
                      <strong className="block break-words">
                        {account.name || "Unnamed user"}
                      </strong>
                      <p className="mt-1 break-words text-xs text-muted-foreground">
                        {account.email || "No email"} · {account.role || "user"}
                      </p>
                    </div>
                    <div className="flex items-center gap-3">
                      <StatusPill
                        value={account.isBanned ? "banned" : "active"}
                      />
                      {account.role !== "admin" ? (
                        <button
                          type="button"
                          disabled={busyId === account._id}
                          onClick={() => void toggleBan(account)}
                          className="font-bold text-primary disabled:opacity-60"
                        >
                          {account.isBanned ? "Unban" : "Ban"}
                        </button>
                      ) : null}
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <EmptyState
                text={
                  usersQuery
                    ? "No users match your search."
                    : "No users yet."
                }
              />
            )}
          </SectionCard>
        ) : null}

        {activeTab === "applications" ? (
          <SectionCard title="Seller applications">
            {showLoading ? (
              <LoadingRows />
            ) : applicationRows.length ? (
              <div className="flex flex-col">
                {applicationRows.map((application, index) => (
                  <div
                    key={application._id || `application-${index}`}
                    className="flex flex-wrap items-center justify-between gap-3 border-b border-border py-4 first:pt-0 last:border-b-0 last:pb-0"
                  >
                    <div className="min-w-0">
                      <strong className="block break-words">
                        {application.businessName || "Seller application"}
                      </strong>
                      <p className="mt-1 break-words text-xs text-muted-foreground">
                        {application.userId
                          ? appUserNames.get(String(application.userId)) ||
                            "Unknown user"
                          : "Unknown user"}{" "}{" "}{" "}
                        · {application.businessDescription || "No description"}
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-3">
                      <StatusPill value={application.status || "pending"} />
                      {application.status === "pending" &&
                      application._id ? (
                        <>
                          <button
                            type="button"
                            disabled={busyId === application._id}
                            onClick={() =>
                              void decideApplication(application, "approved")
                            }
                            className="font-bold text-primary disabled:opacity-60"
                          >
                            Approve
                          </button>
                          <button
                            type="button"
                            disabled={busyId === application._id}
                            onClick={() =>
                              void decideApplication(application, "rejected")
                            }
                            className="font-bold text-destructive disabled:opacity-60"
                          >
                            Reject
                          </button>
                        </>
                      ) : null}
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <EmptyState text="No seller applications yet." />
            )}
          </SectionCard>
        ) : null}

        {activeTab === "listings" ? (
          <SectionCard
            title="Listing moderation"
            action={
              <button
                type="button"
                disabled={showLoading}
                onClick={refreshPendingListings}
                className="text-sm font-bold text-primary disabled:opacity-60"
              >
                Refresh
              </button>
            }
          >
            <p className="mb-4 text-sm leading-6 text-muted-foreground">
              Review pending listings and approve or reject them before they
              appear in the public catalog.
            </p>
            {showLoading ? (
              <LoadingRows />
            ) : listingRows.length ? (
              <div className="flex flex-col">
                {listingRows.map((listing) => (
                  <div
                    key={listing._id}
                    className="flex flex-wrap items-center justify-between gap-3 border-b border-border py-3 first:pt-0 last:border-b-0 last:pb-0"
                  >
                    <div className="min-w-0">
                      <strong className="block break-words">
                        {listing.title}
                      </strong>
                      <p className="mt-1 text-xs text-muted-foreground">
                        {listing.categoryId
                          ? categoryNames.get(String(listing.categoryId)) ||
                            "Uncategorized"
                          : "Uncategorized"}{" "}{formatTaka(listing.price)}
                      </p>
                      <p className="mt-1 line-clamp-2 text-xs text-muted-foreground">
                        {listing.description}
                      </p>
                    </div>
                    <div className="flex items-center gap-3">
                      <StatusPill value={listing.status || "approved"} />
                      {listing.status === "pending" ? (
                        <>
                          <button
                            type="button"
                            disabled={busyId === listing._id}
                            onClick={() =>
                              void decideListing(listing, "approved")
                            }
                            className="text-xs font-bold text-primary disabled:opacity-60"
                          >
                            Approve
                          </button>
                          <button
                            type="button"
                            disabled={busyId === listing._id}
                            onClick={() =>
                              void decideListing(listing, "rejected")
                            }
                            className="text-xs font-bold text-destructive disabled:opacity-60"
                          >
                            Reject
                          </button>
                        </>
                      ) : null}
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <EmptyState text="No listings yet." />
            )}
          </SectionCard>
        ) : null}

        {activeTab === "categories" ? (
          <SectionCard title="Categories">
            <p className="mb-4 text-sm leading-6 text-muted-foreground">
              Inactive categories stay visible here for this session; the
              public catalog only lists active ones.
            </p>
            <form
              onSubmit={addCategory}
              className="mb-5 grid gap-2 rounded-xl bg-muted/50 p-3 sm:grid-cols-[1fr_1fr_1fr_auto]"
            >
              <input
                required
                aria-label="New category name"
                className="field"
                placeholder="Category name"
                value={newCategoryName}
                onChange={(event) => setNewCategoryName(event.target.value)}
              />
              <input
                aria-label="New category description"
                className="field"
                placeholder="Description (optional)"
                maxLength={500}
                value={newCategoryDescription}
                onChange={(event) =>
                  setNewCategoryDescription(event.target.value)
                }
              />
              <input
                type="url"
                aria-label="New category image URL"
                className="field"
                placeholder="Image URL (optional)"
                maxLength={2048}
                value={newCategoryImage}
                onChange={(event) => setNewCategoryImage(event.target.value)}
              />
              <button
                type="submit"
                disabled={categoryBusy}
                className="btn-primary shrink-0"
              >
                {categoryBusy ? "Adding..." : "Add"}
              </button>
            </form>
            {showLoading ? (
              <LoadingRows />
            ) : categoryRows.length ? (
              <div className="flex flex-col">
                {categoryRows.map((category) => (
                  <div
                    key={category._id}
                    className="flex flex-wrap items-center justify-between gap-3 border-b border-border py-4 first:pt-0 last:border-b-0 last:pb-0"
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <CategoryThumbnail
                        name={category.name}
                        image={category.image}
                      />
                      <div className="min-w-0">
                        <strong className="block break-words">
                          {category.name}
                        </strong>
                        {category.description ? (
                          <p className="mt-0.5 line-clamp-2 break-words text-xs text-muted-foreground">
                            {category.description}
                          </p>
                        ) : null}
                        <div className="mt-1">
                          <StatusPill
                            value={category.isActive ? "active" : "inactive"}
                          />
                        </div>
                      </div>
                    </div>
                    <div className="flex flex-wrap items-center gap-3">
                      <button
                        type="button"
                        disabled={categoryBusy}
                        onClick={() => openCategoryEditor(category)}
                        className="text-xs font-bold text-primary disabled:opacity-60"
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        disabled={categoryBusy}
                        onClick={() => void toggleCategory(category)}
                        className="text-xs font-bold text-primary disabled:opacity-60"
                      >
                        {category.isActive ? "Deactivate" : "Activate"}
                      </button>
                      <button
                        type="button"
                        disabled={categoryBusy}
                        onClick={() => void deleteCategory(category)}
                        className="text-xs font-bold text-destructive disabled:opacity-60"
                      >
                        Delete
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <EmptyState text="No categories yet." />
            )}
          </SectionCard>
        ) : null}

        {activeTab === "orders" ? (
          <OrdersPanel
            title="All orders"
            orders={orderRows}
            loading={showLoading}
            readOnly
            detailsBasePath="/dashboard/admin/orders"
            onRefreshOrders={refreshOrders}
          />
        ) : null}

        {activeTab === "payments" ? (
          <SectionCard title="Payments">
            {showLoading ? (
              <LoadingRows />
            ) : paymentRows.length ? (
              <div className="flex flex-col">
                {paymentRows.map((payment) => {
                  const linkedOrder = paymentOrders?.find(
                    (item) => item._id === payment.orderId,
                  );
                  const status =
                    linkedOrder?.status === "refunded"
                      ? "refunded"
                      : payment.status;
                  const attempts = payment.paymentAttempts ?? [];
                  const method = attempts.length
                    ? attempts[attempts.length - 1]?.method || "card"
                    : payment.currency || "—";
                  return (
                    <div
                      key={payment._id}
                      className="flex flex-wrap items-center justify-between gap-3 border-b border-border py-4 first:pt-0 last:border-b-0 last:pb-0"
                    >
                      <div className="min-w-0">
                        <strong className="block break-all">
                          {payment._id}
                        </strong>
                        <p className="mt-1 break-all text-xs text-muted-foreground">
                          {payment.orderId || "No order"} · {method}
                        </p>
                      </div>
                      <div className="flex flex-wrap items-center gap-3">
                        <strong>{formatTaka(payment.amount)}</strong>
                        <StatusPill value={status} />
                        {status === "paid" && payment.orderId ? (
                          <button
                            type="button"
                            disabled={busyId === payment._id}
                            onClick={() => void refundPayment(payment)}
                            className="font-bold text-primary disabled:opacity-60"
                          >
                            Refund
                          </button>
                        ) : null}
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <EmptyState text="No payments yet." />
            )}
          </SectionCard>
        ) : null}

        {activeTab === "reviews" ? (
          <SectionCard title="Reviews">
            {showLoading ? (
              <LoadingRows />
            ) : reviewRows.length ? (
              <div className="flex flex-col">
                {reviewRows.map((review, index) => (
                  <div
                    key={review._id || `review-${index}`}
                    className="flex flex-wrap items-start justify-between gap-3 border-b border-border py-4 first:pt-0 last:border-b-0 last:pb-0"
                  >
                    <div className="min-w-0">
                      <strong className="block">
                        {review.rating} stars
                      </strong>
                      <p className="mt-1 break-words text-sm text-muted-foreground">
                        {review.comment || "No comment."}
                      </p>
                    </div>
                    {review._id ? (
                      <button
                        type="button"
                        disabled={busyId === review._id || review.isRemoved}
                        onClick={() => void removeReview(review)}
                        className="shrink-0 text-xs font-bold text-destructive disabled:opacity-60"
                      >
                        {review.isRemoved ? "Removed" : "Remove"}
                      </button>
                    ) : null}
                  </div>
                ))}
              </div>
            ) : (
              <EmptyState text="No reviews yet." />
            )}
          </SectionCard>
        ) : null}

        {activeTab === "reports" ? (
          <SectionCard title="Reports">
            <p className="mb-4 text-sm leading-6 text-muted-foreground">
              Listing reports aren't stored by the current API yet, so there are
              no reports to review or resolve here.
            </p>
            <EmptyState text="No reports yet." />
          </SectionCard>
        ) : null}

        {activeTab === "profile" ? (
          <SectionCard title="Your profile">
            <ProfileForm
              onSaved={() => {
                void refetch();
              }}
            />
          </SectionCard>
        ) : null}
      </div>

      <ConfirmDialog
        open={confirmRequest !== null}
        onOpenChange={(open) => {
          if (!open && !confirmBusy) setConfirmRequest(null);
        }}
        title={confirmRequest?.title ?? ""}
        description={confirmRequest?.description ?? ""}
        confirmLabel={confirmRequest?.confirmLabel}
        destructive={confirmRequest?.destructive}
        loading={confirmBusy}
        onConfirm={handleConfirm}
      />

      <Dialog
        open={editingCategory !== null}
        onOpenChange={(open) => {
          if (!open) closeCategoryEditor();
        }}
      >
        <DialogContent className="sm:max-w-md">
          <form onSubmit={saveCategory} className="flex flex-col gap-4">
            <DialogHeader>
              <DialogTitle>Edit category</DialogTitle>
              <DialogDescription>
                Update the category name, description, and image shown on the
                homepage and categories page.
              </DialogDescription>
            </DialogHeader>
            <div className="grid gap-3">
              <label className="flex flex-col gap-1 text-xs font-bold">
                Name
                <input
                  required
                  minLength={2}
                  maxLength={60}
                  className="field"
                  value={categoryEditName}
                  onChange={(event) =>
                    setCategoryEditName(event.target.value)
                  }
                />
              </label>
              <label className="flex flex-col gap-1 text-xs font-bold">
                Description
                <textarea
                  rows={3}
                  maxLength={500}
                  className="field"
                  placeholder="Short description (optional)"
                  value={categoryEditDescription}
                  onChange={(event) =>
                    setCategoryEditDescription(event.target.value)
                  }
                />
              </label>
              <label className="flex flex-col gap-1 text-xs font-bold">
                Image URL
                <input
                  type="url"
                  maxLength={2048}
                  className="field"
                  placeholder="https://example.com/image.jpg"
                  value={categoryEditImage}
                  onChange={(event) =>
                    setCategoryEditImage(event.target.value)
                  }
                />
              </label>
              {categoryEditImage.trim() ? (
                <div className="flex items-center gap-3">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={categoryEditImage.trim()}
                    alt=""
                    className="size-16 rounded-lg bg-muted object-cover"
                  />
                  <span className="text-xs text-muted-foreground">
                    Image preview
                  </span>
                </div>
              ) : null}
            </div>
            <DialogFooter>
              <button
                type="button"
                disabled={categoryEditBusy}
                onClick={closeCategoryEditor}
                className="btn-outline"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={categoryEditBusy}
                className="btn-primary"
              >
                {categoryEditBusy ? "Saving..." : "Save changes"}
              </button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </DashboardShell>
  );
}

export default function AdminDashboardPage() {
  return (
    <Suspense fallback={<DashboardLoading />}>
      <AdminDashboardContent />
    </Suspense>
  );
}