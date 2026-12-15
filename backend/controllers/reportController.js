
import Order from "../models/Order.js";

export const getSalesReport = async (req, res, next) => {
  try {
    const { startDate, endDate } = req.query;

    const match = {};

    if (startDate || endDate) {
      match.createdAt = {};

      if (startDate) {
        const start = new Date(startDate);

        if (Number.isNaN(start.getTime())) {
          return res.status(400).json({
            success: false,
            message: "Invalid start date.",
          });
        }

        start.setHours(0, 0, 0, 0);
        match.createdAt.$gte = start;
      }

      if (endDate) {
        const end = new Date(endDate);

        if (Number.isNaN(end.getTime())) {
          return res.status(400).json({
            success: false,
            message: "Invalid end date.",
          });
        }

        end.setHours(23, 59, 59, 999);
        match.createdAt.$lte = end;
      }
    }

    if (
      match.createdAt?.$gte &&
      match.createdAt?.$lte &&
      match.createdAt.$gte > match.createdAt.$lte
    ) {
      return res.status(400).json({
        success: false,
        message: "Start date cannot be after end date.",
      });
    }

    const [
      totalOrders,
      paidOrders,
      pendingPayments,
      failedPayments,
      revenueResult,
      salesTrend,
      topProducts,
    ] = await Promise.all([
      Order.countDocuments(match),

      Order.countDocuments({
        ...match,
        paymentStatus: "Paid",
      }),

      Order.countDocuments({
        ...match,
        paymentStatus: "Pending",
      }),

      Order.countDocuments({
        ...match,
        paymentStatus: "Failed",
      }),

      Order.aggregate([
        {
          $match: {
            ...match,
            paymentStatus: "Paid",
          },
        },
        {
          $group: {
            _id: null,
            totalRevenue: { $sum: "$totalAmount" },
          },
        },
      ]),

      Order.aggregate([
        {
          $match: {
            ...match,
            paymentStatus: "Paid",
          },
        },
        {
          $group: {
            _id: {
              year: { $year: "$createdAt" },
              month: { $month: "$createdAt" },
              day: { $dayOfMonth: "$createdAt" },
            },
            revenue: { $sum: "$totalAmount" },
            orders: { $sum: 1 },
          },
        },
        {
          $sort: {
            "_id.year": 1,
            "_id.month": 1,
            "_id.day": 1,
          },
        },
      ]),

      Order.aggregate([
        {
          $match: {
            ...match,
            paymentStatus: "Paid",
          },
        },
        { $unwind: "$items" },
        {
          $group: {
            _id: "$items.name",
            quantitySold: { $sum: "$items.quantity" },
            revenue: { $sum: "$items.subtotal" },
          },
        },
        { $sort: { quantitySold: -1 } },
        { $limit: 5 },
        {
          $project: {
            _id: 0,
            productName: "$_id",
            quantitySold: 1,
            revenue: 1,
          },
        },
      ]),
    ]);

    res.status(200).json({
      success: true,
      message: "Sales report fetched successfully.",
      data: {
        summary: {
          totalOrders,
          paidOrders,
          pendingPayments,
          failedPayments,
          totalRevenue: revenueResult[0]?.totalRevenue || 0,
        },
        salesTrend,
        topProducts,
      },
    });
  } catch (error) {
    next(error);
  }
};
