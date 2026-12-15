
import mongoose from "mongoose";
import User from "../models/User.js";
import apiResponse from "../utils/apiResponse.js";

// Validate address input
const validateAddress = (data) => {
  const {
    fullName,
    phone,
    addressLine,
    city,
    state,
    pincode,
  } = data;

  if (
    !fullName?.trim() ||
    !phone?.trim() ||
    !addressLine?.trim() ||
    !city?.trim() ||
    !state?.trim() ||
    !pincode?.trim()
  ) {
    return "Please provide all required address fields.";
  }

  if (!/^[0-9]{10}$/.test(phone.trim())) {
    return "Enter a valid 10-digit phone number.";
  }

  if (!/^[0-9]{6}$/.test(pincode.trim())) {
    return "Enter a valid 6-digit pincode.";
  }

  return null;
};

// GET ALL ADDRESSES
export const getAddresses = async (req, res, next) => {
  try {
    const user = await User.findById(req.user._id)
      .select("addresses");

    return apiResponse(
      res,
      200,
      "Addresses fetched successfully",
      user?.addresses || []
    );
  } catch (error) {
    next(error);
  }
};

// ADD ADDRESS
export const addAddress = async (req, res, next) => {
  try {
    const validationError = validateAddress(req.body);

    if (validationError) {
      return res.status(400).json({
        success: false,
        message: validationError,
      });
    }

    const user = await User.findById(req.user._id);

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found.",
      });
    }

    const makeDefault =
      user.addresses.length === 0 ||
      req.body.isDefault === true;

    if (makeDefault) {
      user.addresses.forEach((address) => {
        address.isDefault = false;
      });
    }

    user.addresses.push({
      fullName: req.body.fullName.trim(),
      phone: req.body.phone.trim(),
      addressLine: req.body.addressLine.trim(),
      landmark: req.body.landmark?.trim() || "",
      city: req.body.city.trim(),
      state: req.body.state.trim(),
      pincode: req.body.pincode.trim(),
      isDefault: makeDefault,
    });

    await user.save();

    return apiResponse(
      res,
      201,
      "Address added successfully",
      user.addresses
    );
  } catch (error) {
    next(error);
  }
};

// UPDATE ADDRESS
export const updateAddress = async (req, res, next) => {
  try {
    const { addressId } = req.params;

    if (!mongoose.isValidObjectId(addressId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid address ID.",
      });
    }

    const validationError = validateAddress(req.body);

    if (validationError) {
      return res.status(400).json({
        success: false,
        message: validationError,
      });
    }

    const user = await User.findById(req.user._id);

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found.",
      });
    }

    const address = user.addresses.id(addressId);

    if (!address) {
      return res.status(404).json({
        success: false,
        message: "Address not found.",
      });
    }

    if (req.body.isDefault === true) {
      user.addresses.forEach((item) => {
        item.isDefault = false;
      });
    }

    address.fullName = req.body.fullName.trim();
    address.phone = req.body.phone.trim();
    address.addressLine = req.body.addressLine.trim();
    address.landmark = req.body.landmark?.trim() || "";
    address.city = req.body.city.trim();
    address.state = req.body.state.trim();
    address.pincode = req.body.pincode.trim();

    if (typeof req.body.isDefault === "boolean") {
      address.isDefault = req.body.isDefault;
    }

    // Keep one default address
    if (!user.addresses.some((item) => item.isDefault)) {
      user.addresses[0].isDefault = true;
    }

    await user.save();

    return apiResponse(
      res,
      200,
      "Address updated successfully",
      user.addresses
    );
  } catch (error) {
    next(error);
  }
};

// DELETE ADDRESS
export const deleteAddress = async (req, res, next) => {
  try {
    const { addressId } = req.params;

    if (!mongoose.isValidObjectId(addressId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid address ID.",
      });
    }

    const user = await User.findById(req.user._id);

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found.",
      });
    }

    const address = user.addresses.id(addressId);

    if (!address) {
      return res.status(404).json({
        success: false,
        message: "Address not found.",
      });
    }

    const wasDefault = address.isDefault;

    address.deleteOne();

    if (wasDefault && user.addresses.length > 0) {
      user.addresses[0].isDefault = true;
    }

    await user.save();

    return apiResponse(
      res,
      200,
      "Address deleted successfully",
      user.addresses
    );
  } catch (error) {
    next(error);
  }
};

// SET DEFAULT ADDRESS
export const setDefaultAddress = async (req, res, next) => {
  try {
    const { addressId } = req.params;

    if (!mongoose.isValidObjectId(addressId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid address ID.",
      });
    }

    const user = await User.findById(req.user._id);

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found.",
      });
    }

    const address = user.addresses.id(addressId);

    if (!address) {
      return res.status(404).json({
        success: false,
        message: "Address not found.",
      });
    }

    user.addresses.forEach((item) => {
      item.isDefault = item._id.equals(address._id);
    });

    await user.save();

    return apiResponse(
      res,
      200,
      "Default address updated successfully",
      user.addresses
    );
  } catch (error) {
    next(error);
  }
};
