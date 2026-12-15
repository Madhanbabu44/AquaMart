import { useEffect, useState } from "react";
import api from "../services/api";

const nextStatus = {
  Pending: "Confirmed",
  Confirmed: "Processing",
  Processing: "Shipped",
  Shipped: "Delivered",
};

function AdminOrders() {
  const [orders, setOrders] = useState([]);
  const [statusFilter, setStatusFilter] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const fetchOrders = async () => {
    try {
      setLoading(true);

      const params = statusFilter ? { status: statusFilter } : {};
      const response = await api.get("/orders/admin/all", { params });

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
  }, [statusFilter]);

  const updateStatus = async (orderId, orderStatus) => {
    try {
      const response = await api.patch(`/orders/admin/${orderId}/status`, {
        orderStatus,
      });

      const updatedOrder = response.data.data.order;

      setOrders((previous) =>
        previous.map((order) =>
          order._id === updatedOrder._id ? { ...order, ...updatedOrder } : order
        )
      );

      setMessage(`Order status updated to ${orderStatus}.`);
      setError("");
    } catch (err) {
      setError(err.response?.data?.message || "Status update failed.");
    }
  };

  return (
    <main className="orders-page admin-orders-page">
      <div className="orders-heading">
        <div>
          <p className="section-eyebrow">AQUAMART ADMIN</p>
          <h1>Order Management</h1>
          <p>View customer orders and manage their status.</p>
        </div>

        <select
          className="order-filter"
          value={statusFilter}
          onChange={(event) => setStatusFilter(event.target.value)}
        >
          <option value="">All Orders</option>
          <option value="Pending">Pending</option>
          <option value="Confirmed">Confirmed</option>
          <option value="Processing">Processing</option>
          <option value="Shipped">Shipped</option>
          <option value="Delivered">Delivered</option>
          <option value="Cancelled">Cancelled</option>
        </select>
      </div>

      {message && <p className="order-success-message">{message}</p>}
      {error && <p className="order-error">{error}</p>}

      {loading ? (
        <p>Loading orders...</p>
      ) : orders.length === 0 ? (
        <p>No orders found.</p>
      ) : (
        <div className="admin-orders-table-wrap">
          <table className="admin-orders-table">
            <thead>
              <tr>
                <th>Order</th>
                <th>Customer</th>
                <th>Date</th>
                <th>Amount</th>
                <th>Payment</th>
                <th>Status</th>
                <th>Action</th>
              </tr>
            </thead>

            <tbody>
              {orders.map((order) => (
                <tr key={order._id}>
                  <td>{order.orderReference}</td>
                  <td>
                    {order.user?.name || "Customer"}
                    <small>{order.user?.email}</small>
                  </td>
                  <td>
                    {new Date(order.createdAt).toLocaleDateString("en-IN")}
                  </td>
                  <td>₹{Number(order.totalAmount).toFixed(2)}</td>
                  <td>{order.paymentStatus}</td>
                  <td>
                    <span
                      className={`order-status status-${order.orderStatus.toLowerCase()}`}
                    >
                      {order.orderStatus}
                    </span>
                  </td>
                  <td>
                    {nextStatus[order.orderStatus] &&
                    (order.orderStatus !== "Confirmed" ||
                      order.paymentStatus === "Paid") ? (
                      <button
                        className="order-action-button"
                        onClick={() =>
                          updateStatus(order._id, nextStatus[order.orderStatus])
                        }
                      >
                        Mark {nextStatus[order.orderStatus]}
                      </button>
                    ) : (
                      <span className="no-action">No action</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </main>
  );
}

export default AdminOrders;