
import { useCallback, useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";

import {
  Alert,
  Box,
  Button,
  Checkbox,
  Chip,
  Container,
  Divider,
  FormControlLabel,
  FormControl,
  FormLabel,
  Grid,
  MenuItem,
  Paper,
  Radio,
  RadioGroup,
  Stack,
  TextField,
  Typography,
} from "@mui/material";

import api from "../services/api";
import { useCart } from "../context/CartContext";

const emptyAddress = {
  fullName: "",
  phone: "",
  addressLine: "",
  landmark: "",
  city: "",
  state: "",
  pincode: "",
};

function Checkout() {
  const { cart, cartTotal, refreshCart } = useCart();
  const navigate = useNavigate();

  const [addresses, setAddresses] = useState([]);
  const [selectedAddressId, setSelectedAddressId] = useState("");
  const [useNewAddress, setUseNewAddress] = useState(false);
  const [saveAddress, setSaveAddress] = useState(false);
  const [formData, setFormData] = useState(emptyAddress);

  const [paymentMethod, setPaymentMethod] = useState("Online");

  // Invoice selection
  const [invoiceType, setInvoiceType] = useState("GST");
  const [invoiceSettings, setInvoiceSettings] = useState({
    gstPercentage: 0,
    isGstEnabled: false,
    businessName: "AquaMart Seafood Store",
  });

  const [addressLoading, setAddressLoading] = useState(true);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  // ==========================================
  // FETCH SAVED ADDRESSES
  // ==========================================

  const fetchAddresses = useCallback(async () => {
    try {
      setAddressLoading(true);

      const response = await api.get("/addresses");
      const data = response.data?.data;

      const savedAddresses = Array.isArray(data)
        ? data
        : data?.addresses || [];

      setAddresses(savedAddresses);

      const defaultAddress = savedAddresses.find(
        (address) => address.isDefault
      );

      const initialAddress = defaultAddress || savedAddresses[0];

      if (initialAddress) {
        setSelectedAddressId(initialAddress._id);
        setUseNewAddress(false);

        setFormData({
          fullName: initialAddress.fullName || "",
          phone: initialAddress.phone || "",
          addressLine: initialAddress.addressLine || "",
          landmark: initialAddress.landmark || "",
          city: initialAddress.city || "",
          state: initialAddress.state || "",
          pincode: initialAddress.pincode || "",
        });
      } else {
        setUseNewAddress(true);
      }
    } catch {
      setAddresses([]);
      setUseNewAddress(true);
    } finally {
      setAddressLoading(false);
    }
  }, []);

  // ==========================================
  // FETCH INVOICE SETTINGS
  // ==========================================

  const fetchInvoiceSettings = useCallback(async () => {
    try {
      const response = await api.get("/invoice-settings");

      const data = response.data?.data;

      if (data) {
        setInvoiceSettings({
          gstPercentage: Number(data.gstPercentage) || 0,
          isGstEnabled: Boolean(data.isGstEnabled),
          businessName:
            data.businessName || "AquaMart Seafood Store",
        });

        // If admin disabled GST, select without GST.
        if (!data.isGstEnabled) {
          setInvoiceType("WITHOUT_GST");
        }
      }
    } catch (err) {
      console.error("Invoice settings fetch failed:", err);

      setInvoiceSettings({
        gstPercentage: 0,
        isGstEnabled: false,
        businessName: "AquaMart Seafood Store",
      });

      setInvoiceType("WITHOUT_GST");
    }
  }, []);

  useEffect(() => {
    fetchAddresses();
    fetchInvoiceSettings();
  }, [fetchAddresses, fetchInvoiceSettings]);

  // ==========================================
  // ADDRESS HANDLERS
  // ==========================================

  const handleChange = (e) => {
    const { name, value } = e.target;

    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  const handleSelectAddress = (address) => {
    setSelectedAddressId(address._id);
    setUseNewAddress(false);
    setSaveAddress(false);

    setFormData({
      fullName: address.fullName || "",
      phone: address.phone || "",
      addressLine: address.addressLine || "",
      landmark: address.landmark || "",
      city: address.city || "",
      state: address.state || "",
      pincode: address.pincode || "",
    });

    setError("");
  };

  const handleNewAddress = () => {
    setSelectedAddressId("");
    setUseNewAddress(true);
    setSaveAddress(false);
    setFormData(emptyAddress);
    setError("");
  };

  // ==========================================
  // INVOICE CALCULATION PREVIEW
  // ==========================================

  const invoiceCalculation = useMemo(() => {
    const subtotal = Number(cartTotal) || 0;

    const gstPercentage =
      invoiceType === "GST" && invoiceSettings.isGstEnabled
        ? Number(invoiceSettings.gstPercentage) || 0
        : 0;

    const gstAmount =
      Math.round(
        (subtotal * gstPercentage + Number.EPSILON) / 100 * 100
      ) / 100;

    const totalAmount =
      Math.round(
        (subtotal + gstAmount + Number.EPSILON) * 100
      ) / 100;

    return {
      subtotal,
      gstPercentage,
      gstAmount,
      totalAmount,
    };
  }, [cartTotal, invoiceType, invoiceSettings]);

  // ==========================================
  // RAZORPAY
  // ==========================================

  const openRazorpay = (paymentData, order) => {
    if (!window.Razorpay) {
      throw new Error(
        "Razorpay SDK not loaded. Please refresh the page."
      );
    }

    return new Promise((resolve, reject) => {
      let completed = false;

      const finishReject = (message) => {
        if (completed) return;

        completed = true;
        reject(new Error(message));
      };

      const options = {
        key: paymentData.keyId,
        amount: paymentData.amount,
        currency: paymentData.currency,
        name: "AquaMart",
        description: `Payment for ${order.orderReference}`,
        order_id: paymentData.razorpayOrderId,

        handler: async function (response) {
          try {
            const verifyResponse = await api.post(
              "/payments/verify",
              {
                razorpay_order_id: response.razorpay_order_id,
                razorpay_payment_id: response.razorpay_payment_id,
                razorpay_signature: response.razorpay_signature,
              }
            );

            if (!verifyResponse.data.success) {
              finishReject("Payment verification failed.");
              return;
            }

            if (completed) return;

            completed = true;
            resolve(verifyResponse.data.data.order);
          } catch (err) {
            finishReject(
              err.response?.data?.message ||
                "Payment verification failed. Please contact support."
            );
          }
        },

        prefill: {
          name: formData.fullName,
          contact: formData.phone,
        },

        notes: {
          orderReference: order.orderReference,
        },

        theme: {
          color: "#087d72",
        },

        modal: {
          ondismiss: function () {
            finishReject(
              "Payment was cancelled. Your order is still pending payment."
            );
          },
        },
      };

      const razorpay = new window.Razorpay(options);

      razorpay.on("payment.failed", function (response) {
        finishReject(
          response.error?.description ||
            "Payment failed. Please try again."
        );
      });

      razorpay.open();
    });
  };

  // ==========================================
  // CHECKOUT SUBMIT
  // ==========================================

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    if (!/^\d{10}$/.test(formData.phone.trim())) {
      setError("Enter a valid 10-digit phone number.");
      return;
    }

    if (!/^\d{6}$/.test(formData.pincode.trim())) {
      setError("Enter a valid 6-digit pincode.");
      return;
    }

    if (
      !formData.fullName.trim() ||
      !formData.addressLine.trim() ||
      !formData.city.trim() ||
      !formData.state.trim()
    ) {
      setError("Please complete all delivery address fields.");
      return;
    }

    if (!cart.items || cart.items.length === 0) {
      setError("Your cart is empty.");
      return;
    }

    try {
      setLoading(true);

      if (useNewAddress && saveAddress) {
        await api.post("/addresses", {
          ...formData,
          isDefault: addresses.length === 0,
        });
      }

      const orderResponse = await api.post(
        "/orders/checkout",
        {
          deliveryAddress: {
            fullName: formData.fullName.trim(),
            phone: formData.phone.trim(),
            addressLine: formData.addressLine.trim(),
            landmark: formData.landmark?.trim() || "",
            city: formData.city.trim(),
            state: formData.state.trim(),
            pincode: formData.pincode.trim(),
          },

          paymentMethod,

          // Backend uses this value to generate the invoice.
          invoiceType,
        }
      );

      const order = orderResponse.data.data.order;

      if (paymentMethod === "COD") {
        await refreshCart();
        sessionStorage.setItem("aquamart_last_order", JSON.stringify(order));

        navigate("/order-success", {
          replace: true,
          state: { order },
        });

        return;
      }

      const paymentResponse = await api.post(
        "/payments/create-order",
        {
          orderId: order._id,
        }
      );

      const paymentData = paymentResponse.data.data;

      const verifiedOrder = await openRazorpay(
        paymentData,
        order
      );

      await refreshCart();
      sessionStorage.setItem("aquamart_last_order", JSON.stringify(verifiedOrder));

      navigate("/order-success", {
        replace: true,
        state: { order: verifiedOrder },
      });
    } catch (err) {
      setError(
        err.response?.data?.message ||
          err.message ||
          "Unable to complete checkout. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  // ==========================================
  // EMPTY CART
  // ==========================================

  if (!cart.items || cart.items.length === 0) {
    return (
      <Container
        maxWidth="md"
        sx={{ py: 10, textAlign: "center" }}
      >
        <Paper
          elevation={0}
          sx={{
            p: 5,
            border: "1px solid",
            borderColor: "divider",
            borderRadius: 3,
          }}
        >
          <Typography
            component="h1"
            variant="h5"
            fontWeight={900}
          >
            Your cart is empty
          </Typography>

          <Button
            component={Link}
            to="/shop"
            variant="contained"
            sx={{ mt: 2 }}
          >
            Shop Now
          </Button>
        </Paper>
      </Container>
    );
  }

  // ==========================================
  // UI
  // ==========================================

  return (
    <Container
      maxWidth="lg"
      sx={{ py: { xs: 3, md: 5 } }}
    >
      <Box sx={{ mb: 3 }}>
        <Typography
          sx={{
            color: "primary.main",
            fontSize: 10,
            fontWeight: 800,
            letterSpacing: 1.8,
          }}
        >
          ALMOST THERE
        </Typography>

        <Typography
          component="h1"
          sx={{
            mt: 0.75,
            fontSize: { xs: 29, md: 38 },
            fontWeight: 900,
          }}
        >
          Checkout
        </Typography>

        <Typography
          sx={{ mt: 0.5, color: "text.secondary" }}
        >
          Select your delivery address and payment method.
        </Typography>
      </Box>

      <Grid
        container
        spacing={3}
        alignItems="flex-start"
      >
        {/* =====================================
            LEFT: CHECKOUT FORM
        ===================================== */}

        <Grid size={{ xs: 12, md: 8 }}>
          <Paper
            component="form"
            onSubmit={handleSubmit}
            elevation={0}
            sx={{
              p: { xs: 2, md: 3 },
              border: "1px solid",
              borderColor: "divider",
              borderRadius: 3,
            }}
          >
            <Box
              sx={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                gap: 1,
                mb: 2,
                flexWrap: "wrap",
              }}
            >
              <Typography
                component="h2"
                sx={{ fontSize: 20, fontWeight: 900 }}
              >
                Delivery Address
              </Typography>

              <Button
                variant="outlined"
                size="small"
                onClick={handleNewAddress}
              >
                + Add New
              </Button>
            </Box>

            {error && (
              <Alert severity="error" sx={{ mb: 2 }}>
                {error}
              </Alert>
            )}

            <Typography
              sx={{ mb: 1.5, fontWeight: 800 }}
            >
              Saved Addresses
            </Typography>

            {addressLoading ? (
              <Typography
                color="text.secondary"
                sx={{ py: 2 }}
              >
                Loading saved addresses...
              </Typography>
            ) : addresses.length > 0 ? (
              <Stack spacing={1.5}>
                {addresses.map((address) => {
                  const selected =
                    selectedAddressId === address._id &&
                    !useNewAddress;

                  return (
                    <Paper
                      component="label"
                      key={address._id}
                      variant="outlined"
                      sx={{
                        display: "flex",
                        alignItems: "flex-start",
                        gap: 1,
                        p: 1.5,
                        cursor: "pointer",
                        borderColor: selected
                          ? "primary.main"
                          : "divider",
                        bgcolor: selected
                          ? "rgba(8,125,114,.04)"
                          : "background.paper",
                      }}
                    >
                      <Radio
                        checked={selected}
                        onChange={() =>
                          handleSelectAddress(address)
                        }
                      />

                      <Box sx={{ pt: 1, minWidth: 0 }}>
                        <Box
                          sx={{
                            display: "flex",
                            alignItems: "center",
                            gap: 1,
                            flexWrap: "wrap",
                          }}
                        >
                          <Typography sx={{ fontWeight: 800 }}>
                            {address.fullName}
                          </Typography>

                          {address.isDefault && (
                            <Chip
                              size="small"
                              color="success"
                              label="Default"
                            />
                          )}
                        </Box>

                        <Typography
                          variant="body2"
                          color="text.secondary"
                        >
                          {address.phone}
                        </Typography>

                        <Typography variant="body2">
                          {address.addressLine}
                        </Typography>

                        {address.landmark && (
                          <Typography
                            variant="body2"
                            color="text.secondary"
                          >
                            {address.landmark}
                          </Typography>
                        )}

                        <Typography variant="body2">
                          {address.city}, {address.state} -{" "}
                          {address.pincode}
                        </Typography>
                      </Box>
                    </Paper>
                  );
                })}
              </Stack>
            ) : (
              <Alert severity="info" sx={{ mb: 2 }}>
                No saved addresses. Add a new address below.
              </Alert>
            )}

            {/* NEW ADDRESS */}

            {useNewAddress && (
              <Box sx={{ mt: 3 }}>
                <Typography
                  component="h3"
                  sx={{ mb: 1.5, fontWeight: 900 }}
                >
                  New Delivery Address
                </Typography>

                <Grid container spacing={2}>
                  <Grid size={{ xs: 12, sm: 6 }}>
                    <TextField
                      fullWidth
                      label="Full Name"
                      name="fullName"
                      value={formData.fullName}
                      onChange={handleChange}
                      required
                    />
                  </Grid>

                  <Grid size={{ xs: 12, sm: 6 }}>
                    <TextField
                      fullWidth
                      label="Phone Number"
                      name="phone"
                      type="tel"
                      value={formData.phone}
                      onChange={handleChange}
                      inputProps={{
                        inputMode: "numeric",
                        maxLength: 10,
                      }}
                      required
                    />
                  </Grid>

                  <Grid size={12}>
                    <TextField
                      fullWidth
                      multiline
                      minRows={3}
                      label="Address"
                      name="addressLine"
                      value={formData.addressLine}
                      onChange={handleChange}
                      required
                    />
                  </Grid>

                  <Grid size={12}>
                    <TextField
                      fullWidth
                      label="Landmark (Optional)"
                      name="landmark"
                      value={formData.landmark}
                      onChange={handleChange}
                    />
                  </Grid>

                  <Grid size={{ xs: 12, sm: 6 }}>
                    <TextField
                      fullWidth
                      label="City"
                      name="city"
                      value={formData.city}
                      onChange={handleChange}
                      required
                    />
                  </Grid>

                  <Grid size={{ xs: 12, sm: 6 }}>
                    <TextField
                      fullWidth
                      label="State"
                      name="state"
                      value={formData.state}
                      onChange={handleChange}
                      required
                    />
                  </Grid>

                  <Grid size={{ xs: 12, sm: 6 }}>
                    <TextField
                      fullWidth
                      label="Pincode"
                      name="pincode"
                      value={formData.pincode}
                      onChange={handleChange}
                      inputProps={{
                        inputMode: "numeric",
                        maxLength: 6,
                      }}
                      required
                    />
                  </Grid>
                </Grid>

                <FormControlLabel
                  sx={{ mt: 1 }}
                  control={
                    <Checkbox
                      checked={saveAddress}
                      onChange={(e) =>
                        setSaveAddress(e.target.checked)
                      }
                    />
                  }
                  label="Save this address for future orders"
                />
              </Box>
            )}

            <Divider sx={{ my: 3 }} />

            {/* =====================================
                INVOICE TYPE
            ===================================== */}

            <FormControl fullWidth>
              <FormLabel
                sx={{
                  mb: 1,
                  color: "text.primary",
                  fontWeight: 900,
                }}
              >
                Invoice Type
              </FormLabel>

              <TextField
                select
                fullWidth
                value={invoiceType}
                onChange={(e) =>
                  setInvoiceType(e.target.value)
                }
              >
                {invoiceSettings.isGstEnabled && (
                  <MenuItem value="GST">
                    GST Invoice
                  </MenuItem>
                )}

                <MenuItem value="WITHOUT_GST">
                  Without GST Invoice
                </MenuItem>
              </TextField>

              {invoiceType === "GST" && (
                <Alert severity="info" sx={{ mt: 1.5 }}>
                  GST at {invoiceSettings.gstPercentage}% will
                  be calculated using the administrator's
                  invoice settings.
                </Alert>
              )}

              {invoiceType === "WITHOUT_GST" && (
                <Alert severity="info" sx={{ mt: 1.5 }}>
                  GST will not be added to this demo invoice.
                </Alert>
              )}
            </FormControl>

            <Divider sx={{ my: 3 }} />

            {/* =====================================
                PAYMENT METHOD
            ===================================== */}

            <FormControl component="fieldset" fullWidth>
              <FormLabel
                sx={{
                  mb: 1,
                  color: "text.primary",
                  fontWeight: 900,
                }}
              >
                Payment Method
              </FormLabel>

              <RadioGroup
                value={paymentMethod}
                onChange={(e) =>
                  setPaymentMethod(e.target.value)
                }
              >
                <Paper
                  component="div"
                  onClick={() => setPaymentMethod("Online")}
                  variant="outlined"
                  sx={{
                    p: 1.5,
                    mb: 1,
                    display: "flex",
                    alignItems: "flex-start",
                    cursor: "pointer",
                    borderColor:
                      paymentMethod === "Online"
                        ? "primary.main"
                        : "divider",
                  }}
                >
                  <FormControlLabel
                    value="Online"
                    control={<Radio />}
                    label=""
                    sx={{ mr: 1 }}
                  />

                  <Box sx={{ pt: 0.75 }}>
                    <Typography sx={{ fontWeight: 800 }}>
                      Online Payment
                    </Typography>

                    <Typography
                      variant="body2"
                      color="text.secondary"
                    >
                      Pay securely using Razorpay, UPI, cards
                      or net banking.
                    </Typography>
                  </Box>
                </Paper>

                <Paper
                  component="div"
                  onClick={() => setPaymentMethod("COD")}
                  variant="outlined"
                  sx={{
                    p: 1.5,
                    display: "flex",
                    alignItems: "flex-start",
                    cursor: "pointer",
                    borderColor:
                      paymentMethod === "COD"
                        ? "primary.main"
                        : "divider",
                  }}
                >
                  <FormControlLabel
                    value="COD"
                    control={<Radio />}
                    label=""
                    sx={{ mr: 1 }}
                  />

                  <Box sx={{ pt: 0.75 }}>
                    <Typography sx={{ fontWeight: 800 }}>
                      Cash on Delivery (COD)
                    </Typography>

                    <Typography
                      variant="body2"
                      color="text.secondary"
                    >
                      Pay cash when your order is delivered.
                    </Typography>
                  </Box>
                </Paper>
              </RadioGroup>
            </FormControl>

            <Button
              type="submit"
              variant="contained"
              size="large"
              fullWidth
              disabled={
                loading ||
                addressLoading ||
                (!useNewAddress && !selectedAddressId)
              }
              sx={{ mt: 3 }}
            >
              {loading
                ? "Processing..."
                : paymentMethod === "COD"
                ? "Place COD Order"
                : "Place Order & Pay"}
            </Button>
          </Paper>
        </Grid>

        {/* =====================================
            RIGHT: ORDER SUMMARY
        ===================================== */}

        <Grid size={{ xs: 12, md: 4 }}>
          <Paper
            elevation={0}
            sx={{
              p: 2.5,
              border: "1px solid",
              borderColor: "divider",
              borderRadius: 3,
              position: { md: "sticky" },
              top: 100,
            }}
          >
            <Typography
              component="h2"
              sx={{ fontSize: 19, fontWeight: 900 }}
            >
              Order Summary
            </Typography>

            <Stack spacing={1.5} sx={{ mt: 2 }}>
              {cart.items.map((item) => (
                <Box
                  key={item.product?._id}
                  sx={{
                    display: "flex",
                    justifyContent: "space-between",
                    gap: 2,
                  }}
                >
                  <Typography
                    variant="body2"
                    sx={{ minWidth: 0 }}
                  >
                    {item.product?.name} × {item.quantity}
                  </Typography>

                  <Typography
                    variant="body2"
                    sx={{
                      whiteSpace: "nowrap",
                      fontWeight: 700,
                    }}
                  >
                    ₹
                    {(
                      Number(item.product?.price || 0) *
                      item.quantity
                    ).toFixed(2)}
                  </Typography>
                </Box>
              ))}

              <Divider />

              <Box
                sx={{
                  display: "flex",
                  justifyContent: "space-between",
                }}
              >
                <Typography color="text.secondary">
                  Subtotal
                </Typography>

                <Typography fontWeight={700}>
                  ₹{invoiceCalculation.subtotal.toFixed(2)}
                </Typography>
              </Box>

              <Box
                sx={{
                  display: "flex",
                  justifyContent: "space-between",
                }}
              >
                <Typography color="text.secondary">
                  GST ({invoiceCalculation.gstPercentage}%)
                </Typography>

                <Typography fontWeight={700}>
                  ₹{invoiceCalculation.gstAmount.toFixed(2)}
                </Typography>
              </Box>

              <Divider />

              <Box
                sx={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  gap: 1,
                }}
              >
                <Typography fontWeight={900}>
                  Total Payable
                </Typography>

                <Typography
                  fontWeight={900}
                  color="primary.main"
                  fontSize={21}
                >
                  ₹{invoiceCalculation.totalAmount.toFixed(2)}
                </Typography>
              </Box>

              <Chip
                size="small"
                color={
                  invoiceType === "GST" ? "success" : "default"
                }
                label={
                  invoiceType === "GST"
                    ? "GST Invoice"
                    : "Without GST Invoice"
                }
                sx={{ alignSelf: "flex-start" }}
              />
            </Stack>

            <Alert
              severity="info"
              icon={false}
              sx={{ mt: 2, fontSize: 13 }}
            >
              {paymentMethod === "COD"
                ? "Pay cash when your order is delivered. Your order will be placed immediately."
                : "Secure online payment powered by Razorpay. Your order will be confirmed after payment verification."}
            </Alert>
          </Paper>
        </Grid>
      </Grid>
    </Container>
  );
}

export default Checkout;
