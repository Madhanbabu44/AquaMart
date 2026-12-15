
import { useCallback, useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";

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

  const [addressLoading, setAddressLoading] = useState(true);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  // Load saved addresses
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

      if (defaultAddress) {
        setSelectedAddressId(defaultAddress._id);
        setUseNewAddress(false);
        setFormData({
          fullName: defaultAddress.fullName || "",
          phone: defaultAddress.phone || "",
          addressLine: defaultAddress.addressLine || "",
          landmark: defaultAddress.landmark || "",
          city: defaultAddress.city || "",
          state: defaultAddress.state || "",
          pincode: defaultAddress.pincode || "",
        });
      } else if (savedAddresses.length > 0) {
        const firstAddress = savedAddresses[0];

        setSelectedAddressId(firstAddress._id);
        setFormData({
          fullName: firstAddress.fullName || "",
          phone: firstAddress.phone || "",
          addressLine: firstAddress.addressLine || "",
          landmark: firstAddress.landmark || "",
          city: firstAddress.city || "",
          state: firstAddress.state || "",
          pincode: firstAddress.pincode || "",
        });
      } else {
        setUseNewAddress(true);
      }
    } catch (err) {
      setAddresses([]);
      setUseNewAddress(true);
    } finally {
      setAddressLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchAddresses();
  }, [fetchAddresses]);

  const handleChange = (e) => {
    const { name, value } = e.target;

    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  // Select saved address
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

  // Switch to new address
  const handleNewAddress = () => {
    setSelectedAddressId("");
    setUseNewAddress(true);
    setSaveAddress(false);
    setFormData(emptyAddress);
    setError("");
  };

  // Open Razorpay payment popup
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
                razorpay_order_id:
                  response.razorpay_order_id,
                razorpay_payment_id:
                  response.razorpay_payment_id,
                razorpay_signature:
                  response.razorpay_signature,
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

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    if (!/^\d{10}$/.test(formData.phone)) {
      setError("Enter a valid 10-digit phone number.");
      return;
    }

    if (!/^\d{6}$/.test(formData.pincode)) {
      setError("Enter a valid 6-digit pincode.");
      return;
    }

    if (!formData.fullName.trim() ||
        !formData.addressLine.trim() ||
        !formData.city.trim() ||
        !formData.state.trim()) {
      setError("Please complete all delivery address fields.");
      return;
    }

    if (!cart.items || cart.items.length === 0) {
      setError("Your cart is empty.");
      return;
    }

    try {
      setLoading(true);

      // 1. Save new address if customer requested it
      if (useNewAddress && saveAddress) {
        await api.post("/addresses", {
          ...formData,
          isDefault: addresses.length === 0,
        });
      }

      // 2. Create AquaMart order
      const orderResponse = await api.post(
        "/orders/checkout",
        {
          deliveryAddress: {
            fullName: formData.fullName.trim(),
            phone: formData.phone.trim(),
            addressLine: formData.addressLine.trim(),
            city: formData.city.trim(),
            state: formData.state.trim(),
            pincode: formData.pincode.trim(),
          },
        }
      );

      const order = orderResponse.data.data.order;

      // 3. Create Razorpay order
      const paymentResponse = await api.post(
        "/payments/create-order",
        {
          orderId: order._id,
        }
      );

      const paymentData = paymentResponse.data.data;

      // 4. Open Razorpay and verify payment
      const verifiedOrder = await openRazorpay(
        paymentData,
        order
      );

      // 5. Refresh cart
      await refreshCart();

      // 6. Navigate to success page
      navigate("/order-success", {
        replace: true,
        state: {
          order: verifiedOrder,
        },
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

  if (!cart.items || cart.items.length === 0) {
    return (
      <main className="container empty-state">
        <h2>Your cart is empty</h2>
        <Link to="/shop" className="btn btn-primary">
          Shop Now
        </Link>
      </main>
    );
  }

  return (
    <main className="container checkout-page">

      <div className="shop-heading">
        <span className="eyebrow">ALMOST THERE</span>
        <h1>Checkout</h1>
        <p>
          Select your delivery address and complete payment.
        </p>
      </div>

      <div className="checkout-layout">

        <form
          className="checkout-form"
          onSubmit={handleSubmit}
        >
          <h2>Delivery Address</h2>

          {error && (
            <div className="auth-error">{error}</div>
          )}

          {/* SAVED ADDRESSES */}
          <div className="checkout-saved-addresses">

            <div className="checkout-address-heading">
              <h3>Saved Addresses</h3>

              <button
                type="button"
                onClick={handleNewAddress}
                className="checkout-add-address-btn"
              >
                + Add New
              </button>
            </div>

            {addressLoading ? (
              <p>Loading saved addresses...</p>
            ) : addresses.length > 0 ? (
              <div className="checkout-address-list">

                {addresses.map((address) => (
                  <label
                    key={address._id}
                    className={`checkout-address-option ${
                      selectedAddressId === address._id &&
                      !useNewAddress
                        ? "selected"
                        : ""
                    }`}
                  >
                    <input
                      type="radio"
                      name="savedAddress"
                      checked={
                        selectedAddressId === address._id &&
                        !useNewAddress
                      }
                      onChange={() =>
                        handleSelectAddress(address)
                      }
                    />

                    <div>
                      <strong>{address.fullName}</strong>

                      {address.isDefault && (
                        <span className="checkout-default-badge">
                          Default
                        </span>
                      )}

                      <p>{address.phone}</p>
                      <p>{address.addressLine}</p>
                      {address.landmark && (
                        <p>{address.landmark}</p>
                      )}
                      <p>
                        {address.city}, {address.state} -{" "}
                        {address.pincode}
                      </p>
                    </div>
                  </label>
                ))}

              </div>
            ) : (
              <p>No saved addresses. Add a new address below.</p>
            )}
          </div>

          {/* NEW ADDRESS */}
          {useNewAddress && (
            <div className="checkout-new-address">

              <h3>New Delivery Address</h3>

              <div className="form-group">
                <label>Full Name</label>
                <input
                  name="fullName"
                  value={formData.fullName}
                  onChange={handleChange}
                  placeholder="Enter full name"
                  required
                />
              </div>

              <div className="form-group">
                <label>Phone Number</label>
                <input
                  name="phone"
                  type="tel"
                  inputMode="numeric"
                  maxLength={10}
                  value={formData.phone}
                  onChange={handleChange}
                  placeholder="10-digit phone number"
                  required
                />
              </div>

              <div className="form-group">
                <label>Address</label>
                <textarea
                  name="addressLine"
                  value={formData.addressLine}
                  onChange={handleChange}
                  placeholder="House number, street, area"
                  rows={3}
                  required
                />
              </div>

              <div className="form-group">
                <label>Landmark (Optional)</label>
                <input
                  name="landmark"
                  value={formData.landmark}
                  onChange={handleChange}
                  placeholder="Nearby landmark"
                />
              </div>

              <div className="checkout-two-columns">

                <div className="form-group">
                  <label>City</label>
                  <input
                    name="city"
                    value={formData.city}
                    onChange={handleChange}
                    placeholder="City"
                    required
                  />
                </div>

                <div className="form-group">
                  <label>State</label>
                  <input
                    name="state"
                    value={formData.state}
                    onChange={handleChange}
                    placeholder="State"
                    required
                  />
                </div>

              </div>

              <div className="form-group">
                <label>Pincode</label>
                <input
                  name="pincode"
                  inputMode="numeric"
                  maxLength={6}
                  value={formData.pincode}
                  onChange={handleChange}
                  placeholder="6-digit pincode"
                  required
                />
              </div>

              <label className="checkout-save-address">
                <input
                  type="checkbox"
                  checked={saveAddress}
                  onChange={(e) =>
                    setSaveAddress(e.target.checked)
                  }
                />
                Save this address for future orders
              </label>

            </div>
          )}

          <button
            type="submit"
            className="btn btn-primary checkout-button"
            disabled={
              loading ||
              addressLoading ||
              (!useNewAddress && !selectedAddressId)
            }
          >
            {loading
              ? "Processing Payment..."
              : "Place Order & Pay"}
          </button>

        </form>

        {/* ORDER SUMMARY */}
        <aside className="cart-summary">
          <h2>Order Summary</h2>

          {cart.items.map((item) => (
            <div
              className="summary-row"
              key={item.product?._id}
            >
              <span>
                {item.product?.name} × {item.quantity}
              </span>

              <strong>
                ₹
                {(
                  Number(item.product?.price || 0) *
                  item.quantity
                ).toFixed(2)}
              </strong>
            </div>
          ))}

          <div className="summary-total">
            <span>Total</span>
            <strong>₹{cartTotal.toFixed(2)}</strong>
          </div>

          <p className="checkout-note">
            Secure online payment powered by Razorpay.
            Your order will be confirmed after payment verification.
          </p>
        </aside>

      </div>
    </main>
  );
}

export default Checkout;
