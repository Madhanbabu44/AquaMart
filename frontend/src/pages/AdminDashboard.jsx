
import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api from "../services/api";

function AdminDashboard() {
  const [stats, setStats] = useState({});
  const [recentOrders, setRecentOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");
  const [lastUpdated, setLastUpdated] = useState(null);

  const fetchDashboard = useCallback(async (isRefresh = false) => {
    try {
      if (isRefresh) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }

      setError("");

      const response = await api.get("/dashboard/admin");
      const dashboardData = response.data.data;

      setStats(dashboardData.stats || {});
      setRecentOrders(dashboardData.recentOrders || []);
      setLastUpdated(new Date());
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Unable to load dashboard."
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    fetchDashboard();
  }, [fetchDashboard]);

  const formatAmount = (amount) =>
    Number(amount || 0).toLocaleString("en-IN", {
      style: "currency",
      currency: "INR",
      maximumFractionDigits: 2,
    });

  const formatDate = (date) =>
    date
      ? new Date(date).toLocaleDateString("en-IN", {
          day: "2-digit",
          month: "short",
          year: "numeric",
        })
      : "-";

  const getStatusClass = (status) => {
    const value = status?.toLowerCase();

    if (value === "delivered" || value === "paid") {
      return "status-success";
    }

    if (value === "cancelled" || value === "failed") {
      return "status-danger";
    }

    if (value === "shipped" || value === "processing") {
      return "status-info";
    }

    return "status-warning";
  };

  const statCards = [
    {
      title: "Total Products",
      value: stats.totalProducts ?? 0,
      subtitle: `${stats.activeProducts ?? 0} active products`,
      icon: "📦",
      link: "/admin/products",
      linkText: "Manage products",
    },
    {
      title: "Total Categories",
      value: stats.totalCategories ?? 0,
      subtitle: "Product categories",
      icon: "🗂️",
      link: "/admin/categories",
      linkText: "Manage categories",
    },
    {
      title: "Total Orders",
      value: stats.totalOrders ?? 0,
      subtitle: "All customer orders",
      icon: "🛒",
      link: "/admin/orders",
      linkText: "View orders",
    },
    {
      title: "Pending Orders",
      value: stats.pendingOrders ?? 0,
      subtitle: "Orders to process",
      icon: "⏳",
      link: "/admin/orders",
      linkText: "Process orders",
    },
    {
      title: "Total Paid Revenue",
      value: formatAmount(stats.totalRevenue),
      subtitle: "Successfully paid orders",
      icon: "💰",
      link: null,
      linkText: null,
    },
    {
      title: "Low Stock Products",
      value: stats.lowStockProducts ?? 0,
      subtitle: "Stock quantity ≤ 5",
      icon: "⚠️",
      link: "/admin/products",
      linkText: "Check inventory",
      warning: true,
    },
  ];

  if (loading) {
    return (
      <main className="admin-dashboard">
        <div className="dashboard-loading">
          <div className="dashboard-spinner"></div>
          <p>Loading dashboard...</p>
        </div>
      </main>
    );
  }

  return (
    <main className="admin-dashboard">
      <div className="admin-dashboard-header">
        <div>
          <span className="dashboard-eyebrow">
            AQUAMART MANAGEMENT
          </span>

          <h1>Admin Dashboard</h1>

          <p>
            Monitor your store performance and manage daily operations.
          </p>

          {lastUpdated && (
            <small className="dashboard-updated">
              Last updated: {lastUpdated.toLocaleTimeString("en-IN")}
            </small>
          )}
        </div>

        <div className="dashboard-header-actions">
          <button
            type="button"
            className="dashboard-refresh-btn"
            onClick={() => fetchDashboard(true)}
            disabled={refreshing}
          >
            {refreshing ? "Refreshing..." : "↻ Refresh"}
          </button>

          <Link
            to="/admin/products"
            className="dashboard-primary-link"
          >
            + Add Product
          </Link>
        </div>
      </div>

      {error && (
        <div className="admin-error">
          <span>{error}</span>

          <button
            type="button"
            onClick={() => fetchDashboard(true)}
          >
            Try Again
          </button>
        </div>
      )}

      <section className="dashboard-stats">
        {statCards.map((card) => (
          <article
            key={card.title}
            className={`dashboard-stat-card ${
              card.warning ? "dashboard-warning-card" : ""
            }`}
          >
            <div className="dashboard-stat-top">
              <span>{card.title}</span>
              <span className="dashboard-stat-icon">
                {card.icon}
              </span>
            </div>

            <h2>{card.value}</h2>

            <small>{card.subtitle}</small>

            {card.link && (
              <Link to={card.link}>
                {card.linkText} →
              </Link>
            )}
          </article>
        ))}
      </section>

      <section className="dashboard-quick-actions">
        <div className="dashboard-section-header">
          <div>
            <h2>Quick Actions</h2>
            <p>Frequently used store management options.</p>
          </div>
        </div>

        <div className="dashboard-action-grid">
          <Link to="/admin/products">
            <span className="dashboard-action-icon">📦</span>
            <strong>Manage Products</strong>
            <span>Add, edit and update products.</span>
          </Link>

          <Link to="/admin/categories">
            <span className="dashboard-action-icon">🗂️</span>
            <strong>Manage Categories</strong>
            <span>Create and organize categories.</span>
          </Link>

          <Link to="/admin/orders">
            <span className="dashboard-action-icon">🛒</span>
            <strong>Manage Orders</strong>
            <span>View and update customer orders.</span>
          </Link>
        </div>
      </section>

      <section className="dashboard-recent-orders">
        <div className="dashboard-section-header">
          <div>
            <h2>Recent Orders</h2>
            <p>Latest customer orders from your store.</p>
          </div>

          <Link to="/admin/orders">
            View all orders →
          </Link>
        </div>

        {recentOrders.length === 0 ? (
          <div className="dashboard-empty">
            <span>🛒</span>
            <p>No orders found yet.</p>
          </div>
        ) : (
          <div className="dashboard-table-wrapper">
            <table>
              <thead>
                <tr>
                  <th>Order ID</th>
                  <th>Customer</th>
                  <th>Date</th>
                  <th>Amount</th>
                  <th>Payment</th>
                  <th>Status</th>
                </tr>
              </thead>

              <tbody>
                {recentOrders.map((order) => (
                  <tr key={order._id}>
                    <td>
                      <strong>{order.orderReference}</strong>
                    </td>

                    <td>
                      <div className="dashboard-customer">
                        <strong>
                          {order.user?.name || "Customer"}
                        </strong>

                        <small>
                          {order.user?.email || ""}
                        </small>
                      </div>
                    </td>

                    <td>{formatDate(order.createdAt)}</td>

                    <td>
                      <strong>
                        {formatAmount(order.totalAmount)}
                      </strong>
                    </td>

                    <td>
                      <span
                        className={`dashboard-status ${getStatusClass(
                          order.paymentStatus
                        )}`}
                      >
                        {order.paymentStatus}
                      </span>
                    </td>

                    <td>
                      <span
                        className={`dashboard-status ${getStatusClass(
                          order.orderStatus
                        )}`}
                      >
                        {order.orderStatus}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </main>
  );
}

export default AdminDashboard;
