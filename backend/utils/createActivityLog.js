import ActivityLog from "../models/ActivityLog.js";

const createActivityLog = async ({
  userId,
  action,
  description,
  module = "system",
  targetId = null,
  targetName = "",
  ipAddress = "",
}) => {
  try {
    if (!userId || !action || !description) {
      return null;
    }

    return await ActivityLog.create({
      user: userId,
      action,
      description,
      module,
      targetId,
      targetName,
      ipAddress,
    });
  } catch (error) {
    console.error(
      "Activity log creation failed:",
      error.message
    );

    return null;
  }
};

export default createActivityLog;