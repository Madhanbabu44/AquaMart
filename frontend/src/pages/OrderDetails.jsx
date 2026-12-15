import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import api from "../services/api";

const trackingSteps = [
  "Pending",
  "Confirmed",
  "Processing",
  "Shipped",
  "Delivered",
];

function OrderDetails() {
  const { id } = useParams();

  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const fetchOrder = async () => {
    try {
      const response = await api.get(`/orders/my-orders/${id}`);
      setOrder(response.data.data.order);
      setError("");
    } catch (err) {
      setError(err.response?.data?.message || "Unable to load order.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchOrder();
  }, [id]);

  const handleCancel = async () => {
    const confirmed = window.confirm("Are you sure you want to cancel this order?");
    if (!confirmed) return;

    try {
      const response = await api.patch(`/orders/my-orders/${id}/cancel`);
      setOrder(response.data.data.order);
      setMessage("Order cancelled successfully.");
      setError("");
    } catch (err) {
      setError(err.response?.data?.message || "Unable to cancel order.");
    }
  };

  if (loading) return <main className="orders-page">Loading order...</main>;
  if (error && !order) return <main className="orders-page">{error}</main>;
  if (!order) return null;

  const currentStep = trackingSteps.indexOf(order.orderStatus);
  const canCancel =
    ["Pending", "Confirmed"].includes(order.orderStatus) &&
    ["Pending", "Failed"].includes(order.paymentStatus);

  return (
    <main className="orders-page">
      <Link to="/my-orders" className="back-link">
        ← Back to My Orders
      </Link>

      <div className="order-details-heading">
        <div>
          <p className="section-eyebrow">ORDER DETAILS</p>
          <h1>{order.orderReference}</h1>
          <p>Placed on {new Date(order.createdAt).toLocaleString("en-IN")}</p>
        </div>
        <span className={`order-status status-${order.orderStatus.toLowerCase()}`}>
          {order.orderStatus}
        </span>
      </div>

      {message && <p className="order-success-message">{message}</p>}
      {error && <p className="order-error">{error}</p>}

      {order.orderStatus === "Cancelled" ? (
        <div className="tracking-box">
          <h2>Order Cancelled</h2>
          <p>This order has been cancelled.</p>
        </div>
      ) : (
        <section className="tracking-box">
          <h2>Order Tracking</h2>
          <div className="tracking-steps">
            {trackingSteps.map((step, index) => (
              <div
                key={step}
                className={`tracking-step ${
                  currentStep >= index ? "tracking-complete" : ""
                }`}
              >
                <span className="tracking-dot">{index + 1}</span>
                <span>{step}</span>
              </div>
            ))}
          </div>
        </section>
      )}

      <section className="order-details-grid">
        <div className="order-details-panel">
          <h2>Ordered Products</h2>

          {order.items?.map((item, index) => (
            <div className="ordered-product" key={`${item.product}-${index}`}>
              <img
                src={item.image || "https://placehold.co/90x90?text=Seafood"}
                alt={item.name}
              />
              <div>
                <h3>{item.name}</h3>
                <p>
                  {item.quantity} × ₹{Number(item.price).toFixed(2)} / {item.unit}
                </p>
              </div>
              <strong>₹{Number(item.subtotal).toFixed(2)}</strong>
            </div>
          ))}

          <div className="order-total-row">
            <span>Total Amount</span>
            <strong>₹{Number(order.totalAmount).toFixed(2)}</strong>
          </div>
          <p className="payment-info">
            Payment Status: <strong>{order.paymentStatus}</strong>
          </p>
        </div>

        <div className="order-details-panel">
          <h2>Delivery Address</h2>
          <p><strong>{order.deliveryAddress?.fullName}</strong></p>
          <p>{order.deliveryAddress?.phone}</p>
          <p>{order.deliveryAddress?.addressLine}</p>
          <p>
            {order.deliveryAddress?.city}, {order.deliveryAddress?.state}
          </p>
          <p>{order.deliveryAddress?.pincode}</p>
        </div>
      </section>

      {canCancel && (
        <button className="cancel-order-button" onClick={handleCancel}>
          Cancel Order
        </button>
      )}
    </main>
  );
}

export default OrderDetails;