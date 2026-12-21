"use client";

import { useParams } from "next/navigation";
import { OrderDetailView } from "@/components/marketplace/order-detail";

export default function AdminOrderDetailPage() {
  const params = useParams<{ id: string }>();
  const orderId = String(params?.id ?? "");
  return <OrderDetailView orderId={orderId} dashboardRole="admin" />;
}
