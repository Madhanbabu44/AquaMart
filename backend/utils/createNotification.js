
import Notification from "../models/Notification.js";
import User from "../models/User.js";

export const createNotification = async ({
  userId,
  title,
  message,
  type = "system",
  link = "",
}) => {
  try {
    if (!userId || !title || !message) return null;

    return await Notification.create({
      user: userId,
      title,
      message,
      type,
      link,
    });
  } catch (error) {
    // Notification failure should not interrupt order/payment flow.
    console.error("Notification creation failed:", error.message);
    return null;
  }
};

export const notifyAllAdmins = async ({
  title,
  message,
  type = "system",
  link = "",
}) => {
  try {
    const admins = await User.find({
      role: "admin",
      isActive: true,
    }).select("_id");

    return await Promise.all(
      admins.map((admin) =>
        createNotification({
          userId: admin._id,
          title,
          message,
          type,
          link,
        })
      )
    );
  } catch (error) {
    console.error("Admin notification failed:", error.message);
    return [];
  }
};
