import InvoiceSetting from "../models/InvoiceSetting.js";

// Get GST settings
export const getInvoiceSettings = async (req, res, next) => {
  try {
    let settings = await InvoiceSetting.findOne();

    if (!settings) {
      settings = await InvoiceSetting.create({});
    }

    res.status(200).json({
      success: true,
      data: settings,
    });
  } catch (error) {
    next(error);
  }
};

// Update GST settings - Admin only
export const updateInvoiceSettings = async (req, res, next) => {
  try {
    const {
      businessName,
      businessAddress,
      gstin,
      state,
      invoicePrefix,
      gstPercentage,
      isGstEnabled,
    } = req.body;

    if (
      gstPercentage !== undefined &&
      (!Number.isFinite(Number(gstPercentage)) ||
        Number(gstPercentage) < 0 ||
        Number(gstPercentage) > 100)
    ) {
      return res.status(400).json({
        success: false,
        message: "GST percentage must be between 0 and 100.",
      });
    }

    const updateData = {};

    if (businessName !== undefined) updateData.businessName = businessName;
    if (businessAddress !== undefined) updateData.businessAddress = businessAddress;
    if (gstin !== undefined) updateData.gstin = gstin;
    if (state !== undefined) updateData.state = state;
    if (invoicePrefix !== undefined) updateData.invoicePrefix = invoicePrefix;

    if (gstPercentage !== undefined) {
      updateData.gstPercentage = Number(gstPercentage);
    }

    if (isGstEnabled !== undefined) {
      updateData.isGstEnabled = isGstEnabled;
    }

    const settings = await InvoiceSetting.findOneAndUpdate(
      {},
      { $set: updateData, $setOnInsert: {} },
      {
        new: true,
        upsert: true,
        runValidators: true,
        setDefaultsOnInsert: true,
      }
    );

    res.status(200).json({
      success: true,
      message: "Invoice settings updated successfully.",
      data: settings,
    });
  } catch (error) {
    next(error);
  }
};