
import Product from "../models/Product.js";
import Category from "../models/Category.js";
import Order from "../models/Order.js";

export const getAdminDashboard = async (req, res, next) => {
  try {
    const [
      totalProducts,
      activeProducts,
      totalCategories,
      totalOrders,
      pendingOrders,
      lowStockProducts,
      revenueResult,
      recentOrders,
    ] = await Promise.all([
      Product.countDocuments(),
      Product.countDocuments({ status: "active" }),
      Category.countDocuments(),
      Order.countDocuments(),
      Order.countDocuments({
        orderStatus: { $in: ["Pending", "Confirmed", "Processing"] },
      }),
      Product.countDocuments({
        status: "active",
        stock: { $lte: 5 },
      }),
      Order.aggregate([
        { $match: { paymentStatus: "Paid" } },
        {
          $group: {
            _id: null,
            totalRevenue: { $sum: "$totalAmount" },
          },
        },
      ]),
      Order.find()
        .populate("user", "name email")
        .sort({ createdAt: -1 })
        .limit(5)
        .select(
          "orderReference user totalAmount orderStatus paymentStatus createdAt"
        ),
    ]);

    const totalRevenue = revenueResult[0]?.totalRevenue || 0;

    res.status(200).json({
      success: true,
      message: "Dashboard data fetched successfully.",
      data: {
        stats: {
          totalProducts,
          activeProducts,
          totalCategories,
          totalOrders,
          pendingOrders,
          lowStockProducts,
          totalRevenue,
        },
        recentOrders,
      },
    });
  } catch (error) {
    next(error);
  }
};
