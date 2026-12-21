import type { Request, Response } from "express";
import mongoose, { Types } from "mongoose";
import type { AuthContext } from "../../middlewares/auth.js";
import { AppError } from "../../utils/app-error.js";
import {
  buildReceiptNumber,
  buildReceiptPdf,
} from "../../utils/receipt-pdf.js";

type OrderStatusHistoryEntry = {
  status?: string;
  changedAt?: Date | string;
  changedBy?: Types.ObjectId | string;
  note?: string;
};

type OrderDetailPaymentAttempt = {
  attemptId?: string;
  transactionId?: string;
  status?: string;
  amount?: number;
  currency?: string;
  method?: string;
  paidAt?: Date | string;
  createdAt?: Date | string;
};

type OrderDetailAggregate = {
  _id: Types.ObjectId;
  buyerId?: Types.ObjectId;
  sellerId?: Types.ObjectId;
  listingId?: Types.ObjectId;
  amount?: number;
  status?: string;
  paymentStatus?: string;
  shippingAddress?: string;
  recipientName?: string;
  recipientPhone?: string;
  listingTitle?: string;
  listingImage?: string | null;
  cancellationReason?: string;
  statusHistory?: OrderStatusHistoryEntry[];
  createdAt?: Date;
  updatedAt?: Date;
  listing?: {
    _id?: Types.ObjectId;
    title?: string;
    description?: string;
    images?: string[];
    price?: number;
    condition?: string;
    location?: string;
    categoryId?: Types.ObjectId;
    categoryName?: string | null;
    status?: string;
  } | null;
  seller?: {
    _id?: Types.ObjectId;
    name?: string;
    businessName?: string;
    email?: string;
  } | null;
  buyer?: {
    _id?: Types.ObjectId;
    name?: string;
    email?: string;
  } | null;
  payment?: {
    _id?: Types.ObjectId;
    orderId?: Types.ObjectId;
    amount?: number;
    currency?: string;
    status?: string;
    createdAt?: Date;
    updatedAt?: Date;
    paymentAttempts?: OrderDetailPaymentAttempt[];
  } | null;
  review?: {
    _id?: Types.ObjectId;
    rating?: number;
    comment?: string;
    createdAt?: Date;
    isRemoved?: boolean;
  } | null;
};

const buildOrderAccessFilter = (auth: AuthContext, orderId: Types.ObjectId) => {
  if (auth.role === "admin") return { _id: orderId };
  const userId = new Types.ObjectId(auth.userId);
  return {
    _id: orderId,
    $or: [{ buyerId: userId }, { sellerId: userId }],
  };
};

const findPaidAttempt = (
  attempts?: OrderDetailPaymentAttempt[],
): OrderDetailPaymentAttempt | undefined => {
  if (!Array.isArray(attempts)) return undefined;
  const paidAttempts = attempts.filter((attempt) => attempt.status === "paid");
  paidAttempts.sort((a, b) => {
    const aTime = new Date(a.paidAt ?? a.createdAt ?? 0).getTime();
    const bTime = new Date(b.paidAt ?? b.createdAt ?? 0).getTime();
    return bTime - aTime;
  });
  return paidAttempts[0];
};

export const createOrder = async (
  req: Request,
  res: Response,
): Promise<void> => {
  const auth = res.locals.auth as AuthContext;
  const listingId = new Types.ObjectId(req.body.listingId);
  const buyerId = new Types.ObjectId(auth.userId);
  const session = await mongoose.startSession();

  try {
    let createdOrderId: Types.ObjectId | undefined;

    await session.withTransaction(async () => {
      const listings = mongoose.connection.collection("listings");
      const listing = await listings.findOne(
        { _id: listingId, status: "approved" },
        { session },
      );

      if (!listing) {
        throw new AppError(
          409,
          "VALIDATION_ERROR",
          "This listing is no longer available.",
        );
      }
      if (listing.sellerId.toString() === buyerId.toString()) {
        throw new AppError(
          403,
          "FORBIDDEN",
          "You cannot buy your own listing.",
        );
      }

      const claim = await listings.updateOne(
        { _id: listingId, status: "approved" },
        {
          $set: {
            status: "sold",
            updatedAt: new Date(),
          },
        },
        { session },
      );
      if (claim.modifiedCount !== 1) {
        throw new AppError(
          409,
          "VALIDATION_ERROR",
          "This listing was claimed by another buyer.",
        );
      }

      const now = new Date();
      const order = {
        buyerId,
        sellerId: listing.sellerId,
        listingId,
        amount: listing.price,
        status: "pending",
        paymentStatus: "unpaid",
        shippingAddress: req.body.shippingAddress,
        recipientName: req.body.recipientName,
        recipientPhone: req.body.recipientPhone,
        listingTitle: listing.title,
        listingImage: listing.images?.[0] ?? null,
        statusHistory: [
          { status: "pending", changedAt: now, changedBy: buyerId },
        ],
        createdAt: now,
        updatedAt: now,
      };

      const result = await mongoose.connection
        .collection("orders")
        .insertOne(order, { session });
      createdOrderId = result.insertedId;

      await mongoose.connection.collection("payments").insertOne(
        {
          orderId: result.insertedId,
          amount: listing.price,
          status: "pending",
          paymentAttempts: [],
          createdAt: now,
          updatedAt: now,
        },
        { session },
      );
    });

    res.status(201).json({
      success: true,
      data: { _id: createdOrderId },
    });
  } finally {
    await session.endSession();
  }
};

export const listMyOrders = async (
  _req: Request,
  res: Response,
): Promise<void> => {
  const auth = res.locals.auth as AuthContext;
  const orders = await mongoose.connection
    .collection("orders")
    .find({ buyerId: new Types.ObjectId(auth.userId) })
    .sort({ createdAt: -1 })
    .toArray();

  res.status(200).json({ success: true, data: orders });
};

export const listMySales = async (
  _req: Request,
  res: Response,
): Promise<void> => {
  const auth = res.locals.auth as AuthContext;
  const orders = await mongoose.connection
    .collection("orders")
    .find({ sellerId: new Types.ObjectId(auth.userId) })
    .sort({ createdAt: -1 })
    .toArray();

  res.status(200).json({ success: true, data: orders });
};

export const getOwnedOrder = async (
  req: Request,
  res: Response,
): Promise<void> => {
  const auth = res.locals.auth as AuthContext;
  const id = typeof req.params.id === "string" ? req.params.id : "";
  if (!Types.ObjectId.isValid(id)) {
    throw new AppError(404, "NOT_FOUND", "Order was not found.");
  }

  const orderId = new Types.ObjectId(id);
  const rows = await mongoose.connection
    .collection("orders")
    .aggregate<OrderDetailAggregate>([
      { $match: buildOrderAccessFilter(auth, orderId) },
      {
        $lookup: {
          from: "listings",
          localField: "listingId",
          foreignField: "_id",
          as: "listingDocs",
        },
      },
      {
        $lookup: {
          from: "categories",
          let: {
            categoryId: { $arrayElemAt: ["$listingDocs.categoryId", 0] },
          },
          pipeline: [
            { $match: { $expr: { $eq: ["$_id", "$$categoryId"] } } },
            { $project: { name: 1 } },
          ],
          as: "categoryDocs",
        },
      },
      {
        $lookup: {
          from: "users",
          localField: "sellerId",
          foreignField: "_id",
          as: "sellerDocs",
        },
      },
      {
        $lookup: {
          from: "users",
          localField: "buyerId",
          foreignField: "_id",
          as: "buyerDocs",
        },
      },
      {
        $lookup: {
          from: "payments",
          localField: "_id",
          foreignField: "orderId",
          as: "paymentDocs",
        },
      },
      {
        $lookup: {
          from: "reviews",
          localField: "_id",
          foreignField: "orderId",
          as: "reviewDocs",
        },
      },
      {
        $project: {
          _id: 1,
          buyerId: 1,
          sellerId: 1,
          listingId: 1,
          amount: 1,
          status: 1,
          paymentStatus: 1,
          shippingAddress: 1,
          recipientName: 1,
          recipientPhone: 1,
          listingTitle: 1,
          listingImage: 1,
          cancellationReason: 1,
          statusHistory: { $ifNull: ["$statusHistory", []] },
          createdAt: 1,
          updatedAt: 1,
          listing: {
            $let: {
              vars: {
                listing: {
                  $ifNull: [{ $arrayElemAt: ["$listingDocs", 0] }, null],
                },
                category: {
                  $ifNull: [{ $arrayElemAt: ["$categoryDocs", 0] }, null],
                },
              },
              in: {
                $cond: [
                  { $ne: ["$$listing", null] },
                  {
                    _id: "$$listing._id",
                    title: "$$listing.title",
                    description: "$$listing.description",
                    images: "$$listing.images",
                    price: "$$listing.price",
                    condition: "$$listing.condition",
                    location: "$$listing.location",
                    categoryId: "$$listing.categoryId",
                    categoryName: {
                      $cond: [
                        { $ne: ["$$category", null] },
                        "$$category.name",
                        null,
                      ],
                    },
                    status: "$$listing.status",
                  },
                  null,
                ],
              },
            },
          },
          seller: {
            $let: {
              vars: {
                seller: {
                  $ifNull: [{ $arrayElemAt: ["$sellerDocs", 0] }, null],
                },
              },
              in: {
                $cond: [
                  { $ne: ["$$seller", null] },
                  {
                    _id: "$$seller._id",
                    name: "$$seller.name",
                    businessName: "$$seller.businessName",
                    email: "$$seller.email",
                  },
                  null,
                ],
              },
            },
          },
          buyer: {
            $let: {
              vars: {
                buyer: {
                  $ifNull: [{ $arrayElemAt: ["$buyerDocs", 0] }, null],
                },
              },
              in: {
                $cond: [
                  { $ne: ["$$buyer", null] },
                  {
                    _id: "$$buyer._id",
                    name: "$$buyer.name",
                    email: "$$buyer.email",
                  },
                  null,
                ],
              },
            },
          },
          payment: {
            $let: {
              vars: {
                payment: {
                  $ifNull: [{ $arrayElemAt: ["$paymentDocs", 0] }, null],
                },
              },
              in: {
                $cond: [
                  { $ne: ["$$payment", null] },
                  {
                    _id: "$$payment._id",
                    orderId: "$$payment.orderId",
                    amount: "$$payment.amount",
                    currency: "$$payment.currency",
                    status: "$$payment.status",
                    createdAt: "$$payment.createdAt",
                    updatedAt: "$$payment.updatedAt",
                    paymentAttempts: {
                      $map: {
                        input: { $ifNull: ["$$payment.paymentAttempts", []] },
                        as: "attempt",
                        in: {
                          attemptId: "$$attempt.attemptId",
                          transactionId: "$$attempt.transactionId",
                          status: "$$attempt.status",
                          amount: "$$attempt.amount",
                          currency: "$$attempt.currency",
                          method: "$$attempt.method",
                          paidAt: "$$attempt.paidAt",
                          createdAt: "$$attempt.createdAt",
                        },
                      },
                    },
                  },
                  null,
                ],
              },
            },
          },
          review: {
            $let: {
              vars: {
                review: {
                  $ifNull: [{ $arrayElemAt: ["$reviewDocs", 0] }, null],
                },
              },
              in: {
                $cond: [
                  { $ne: ["$$review", null] },
                  {
                    _id: "$$review._id",
                    rating: "$$review.rating",
                    comment: "$$review.comment",
                    createdAt: "$$review.createdAt",
                    isRemoved: "$$review.isRemoved",
                  },
                  null,
                ],
              },
            },
          },
        },
      },
    ])
    .toArray();

  const order = rows[0];
  if (!order) {
    throw new AppError(404, "NOT_FOUND", "Order was not found.");
  }

  const buyerId = order.buyerId ? order.buyerId.toString() : "";
  const sellerId = order.sellerId ? order.sellerId.toString() : "";
  const buyerName = order.buyer?.name ?? null;
  const sellerName = order.seller?.name ?? null;

  const statusHistory = (order.statusHistory ?? [])
    .map((entry) => {
      const changedById = entry.changedBy ? String(entry.changedBy) : "";
      let changedByRole = "system";
      let changedByName: string | null = null;

      if (changedById && changedById === buyerId) {
        changedByRole = "buyer";
        changedByName = buyerName;
      } else if (changedById && changedById === sellerId) {
        changedByRole = "seller";
        changedByName = sellerName;
      } else if (changedById) {
        changedByRole = "admin";
      }

      return {
        status: entry.status,
        changedAt: entry.changedAt,
        changedBy: changedById || undefined,
        changedByRole,
        changedByName,
        note: entry.note,
      };
    })
    .sort((a, b) => {
      const aTime = a.changedAt ? new Date(a.changedAt).getTime() : 0;
      const bTime = b.changedAt ? new Date(b.changedAt).getTime() : 0;
      return aTime - bTime;
    });

  const history =
    statusHistory.length > 0
      ? statusHistory
      : [
          {
            status: order.status || "pending",
            changedAt: order.createdAt,
            changedBy: buyerId || undefined,
            changedByRole: "buyer",
            changedByName: buyerName,
            note: undefined,
          },
        ];

  const attempts = order.payment?.paymentAttempts ?? [];
  const paidAttempt = findPaidAttempt(attempts);
  const payment = order.payment
    ? {
        _id: order.payment._id,
        orderId: order.payment.orderId,
        status: order.payment.status,
        amount: order.payment.amount,
        currency: order.payment.currency || "BDT",
        paidAt:
          paidAttempt?.paidAt ??
          (order.payment.status === "paid"
            ? (order.payment.updatedAt ?? null)
            : null),
        transactionId: paidAttempt?.transactionId ?? null,
        method: paidAttempt?.method ?? null,
        attempts,
        createdAt: order.payment.createdAt,
        updatedAt: order.payment.updatedAt,
      }
    : null;

  const receiptAvailable = order.paymentStatus === "paid";

  res.status(200).json({
    success: true,
    data: {
      _id: order._id,
      buyerId: order.buyerId,
      sellerId: order.sellerId,
      listingId: order.listingId,
      amount: order.amount,
      status: order.status,
      paymentStatus: order.paymentStatus,
      shippingAddress: order.shippingAddress,
      recipientName: order.recipientName,
      recipientPhone: order.recipientPhone,
      listingTitle: order.listingTitle,
      listingImage: order.listingImage ?? null,
      cancellationReason: order.cancellationReason,
      statusHistory: history,
      createdAt: order.createdAt,
      updatedAt: order.updatedAt,
      listing: order.listing ?? null,
      seller: order.seller ?? null,
      buyer: order.buyer ?? null,
      payment,
      review: order.review ?? null,
      receiptAvailable,
      receiptNumber: buildReceiptNumber(order._id.toString()),
    },
  });
};

export const downloadOrderReceipt = async (
  req: Request,
  res: Response,
): Promise<void> => {
  const auth = res.locals.auth as AuthContext;
  const id = typeof req.params.id === "string" ? req.params.id : "";
  if (!Types.ObjectId.isValid(id)) {
    throw new AppError(404, "NOT_FOUND", "Order was not found.");
  }

  const orderId = new Types.ObjectId(id);
  const order = await mongoose.connection
    .collection("orders")
    .findOne(buildOrderAccessFilter(auth, orderId));

  if (!order) {
    throw new AppError(404, "NOT_FOUND", "Order was not found.");
  }
  if (order.paymentStatus !== "paid") {
    throw new AppError(
      409,
      "VALIDATION_ERROR",
      "Receipts are only available for paid orders.",
    );
  }

  const [listing, seller, buyer, payment] = await Promise.all([
    order.listingId
      ? mongoose.connection
          .collection("listings")
          .findOne(
            { _id: order.listingId },
            { projection: { title: 1, description: 1, images: 1 } },
          )
      : Promise.resolve(null),
    order.sellerId
      ? mongoose.connection
          .collection("users")
          .findOne(
            { _id: order.sellerId },
            { projection: { name: 1, businessName: 1, email: 1 } },
          )
      : Promise.resolve(null),
    order.buyerId
      ? mongoose.connection
          .collection("users")
          .findOne(
            { _id: order.buyerId },
            { projection: { name: 1, email: 1 } },
          )
      : Promise.resolve(null),
    mongoose.connection
      .collection("payments")
      .findOne({ orderId: order._id }),
  ]);

  const attempts = Array.isArray(payment?.paymentAttempts)
    ? (payment.paymentAttempts as OrderDetailPaymentAttempt[])
    : [];
  const paidAttempt = findPaidAttempt(attempts);

  const paidAt =
    paidAttempt?.paidAt ??
    (payment?.status === "paid"
      ? (payment.updatedAt ?? order.updatedAt ?? null)
      : (order.updatedAt ?? null));

  const pdf = buildReceiptPdf({
    receiptNumber: buildReceiptNumber(order._id.toString()),
    orderId: order._id.toString(),
    issuedAt: new Date(),
    paidAt: paidAt ? new Date(paidAt) : null,
    buyerName: buyer?.name ?? order.recipientName ?? "Customer",
    buyerEmail: buyer?.email ?? null,
    recipientName: order.recipientName ?? null,
    recipientPhone: order.recipientPhone ?? null,
    shippingAddress: order.shippingAddress ?? null,
    listingTitle: listing?.title ?? order.listingTitle ?? "Listing",
    sellerName:
      seller?.businessName || seller?.name || "Bechedaw seller",
    sellerEmail: seller?.email ?? null,
    amount: typeof order.amount === "number" ? order.amount : 0,
    currency: payment?.currency || "BDT",
    paymentStatus: order.paymentStatus,
    orderStatus: order.status,
    paymentMethod: paidAttempt?.method ?? null,
    transactionId: paidAttempt?.transactionId ?? null,
  });

  const filename = `bechedaw-receipt-${order._id.toString().slice(-8)}.pdf`;
  res.setHeader("Content-Type", "application/pdf");
  res.setHeader("Content-Disposition", `attachment; filename="${filename}"`);
  res.setHeader("Content-Length", String(pdf.length));
  res.setHeader("Cache-Control", "no-store");
  res.status(200).send(pdf);
};

export const updateOrderStatus = async (
  req: Request,
  res: Response,
): Promise<void> => {
  const auth = res.locals.auth as AuthContext;
  const id = typeof req.params.id === "string" ? req.params.id : "";
  if (!Types.ObjectId.isValid(id)) {
    throw new AppError(404, "NOT_FOUND", "Order was not found.");
  }

  const orderId = new Types.ObjectId(id);
  const order = await mongoose.connection.collection("orders").findOne({
    _id: orderId,
  });
  if (!order) {
    throw new AppError(404, "NOT_FOUND", "Order was not found.");
  }

  const requestedStatus = req.body.status as
    | "cancelled"
    | "shipped"
    | "delivered"
    | "refunded";
  let allowed = false;

  if (
    requestedStatus === "cancelled" &&
    order.buyerId.toString() === auth.userId &&
    order.status === "pending"
  ) {
    allowed = true;
  }
  if (
    requestedStatus === "shipped" &&
    order.sellerId.toString() === auth.userId &&
    order.status === "confirmed"
  ) {
    allowed = true;
  }
  if (
    requestedStatus === "delivered" &&
    order.buyerId.toString() === auth.userId &&
    order.status === "shipped"
  ) {
    allowed = true;
  }
  if (
    requestedStatus === "refunded" &&
    auth.role === "admin" &&
    order.paymentStatus === "paid"
  ) {
    allowed = true;
  }

  if (!allowed) {
    throw new AppError(
      409,
      "VALIDATION_ERROR",
      "This order status transition is not allowed.",
    );
  }

  const now = new Date();
  await mongoose.connection.collection("orders").updateOne(
    { _id: orderId },
    {
      $set: {
        status: requestedStatus,
        ...(requestedStatus === "cancelled"
          ? { paymentStatus: "unpaid" }
          : {}),
        ...(requestedStatus === "refunded"
          ? { paymentStatus: "refunded" }
          : {}),
        updatedAt: now,
      },
      $push: {
        statusHistory: {
          status: requestedStatus,
          changedAt: now,
          changedBy: new Types.ObjectId(auth.userId),
        },
      },
    } as never,
  );

  if (requestedStatus === "cancelled") {
    await mongoose.connection.collection("listings").updateOne(
      { _id: order.listingId, status: "sold" },
      { $set: { status: "approved", updatedAt: now } },
    );
  }

  res.status(200).json({
    success: true,
    data: { status: requestedStatus },
  });
};
