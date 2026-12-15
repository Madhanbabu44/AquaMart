import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api from "../services/api";

function MyOrders() {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const fetchOrders = async () => {
    try {
      setLoading(true);
      const response = await api.get("/orders/my-orders");
      setOrders(response.data.data.orders || []);
      setError("");
    } catch (err) {
      setError(err.response?.data?.message || "Unable to load orders.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchOrders();
  }, []);

  const formatDate = (date) =>
    new Date(date).toLocaleDateString("en-IN", {
      day: "numeric",
      month: "short",
      year: "numeric",
    });

  if (loading) return <div className="orders-page">Loading orders...</div>;

  return (
    <main className="orders-page">
      <div className="orders-heading">
        <div>
          <p className="section-eyebrow">YOUR AQUAMART ACCOUNT</p>
          <h1>My Orders</h1>
          <p>View and track your seafood orders.</p>
        </div>
        <Link to="/shop" className="order-shop-link">
          Continue Shopping
        </Link>
      </div>

      {error && <p className="order-error">{error}</p>}

      {!orders.length && !error ? (
        <div className="empty-orders">
          <h2>No orders yet</h2>
          <p>Your placed orders will appear here.</p>
          <Link to="/shop" className="order-primary-button">
            Explore Products
          </Link>
        </div>
      ) : (
        <div className="orders-list">
          {orders.map((order) => (
            <article className="order-card" key={order._id}>
              <div className="order-card-top">
                <div>
                  <span className="order-label">ORDER REFERENCE</span>
                  <h3>{order.orderReference}</h3>
                </div>
                <span
                  className={`order-status status-${order.orderStatus.toLowerCase()}`}
                >
                  {order.orderStatus}
                </span>
              </div>

              <div className="order-card-info">
                <div>
                  <span className="order-label">ORDER DATE</span>
                  <p>{formatDate(order.createdAt)}</p>
                </div>
                <div>
                  <span className="order-label">ITEMS</span>
                  <p>{order.items?.length || 0} products</p>
                </div>
                <div>
                  <span className="order-label">TOTAL</span>
                  <p>₹{Number(order.totalAmount).toFixed(2)}</p>
                </div>
                <div>
                  <span className="order-label">PAYMENT</span>
                  <p>{order.paymentStatus}</p>
                </div>
              </div>

              <div className="order-card-bottom">
                <span>
                  {order.items?.slice(0, 2).map((item) => item.name).join(", ")}
                  {order.items?.length > 2 ? " and more" : ""}
                </span>
                <Link to={`/orders/${order._id}`} className="order-details-link">
                  View Details →
                </Link>
              </div>
            </article>
          ))}
        </div>
      )}
    </main>
  );
}

export default MyOrders;