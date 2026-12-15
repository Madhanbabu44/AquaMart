
import { useCallback, useEffect, useMemo, useState } from "react";
import api from "../services/api";

function AdminReports() {
  const [report, setReport] = useState({
    summary: {},
    salesTrend: [],
    topProducts: [],
  });

  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const fetchReport = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const params = {};

      if (startDate) params.startDate = startDate;
      if (endDate) params.endDate = endDate;

      const response = await api.get("/reports/sales", { params });

      setReport({
        summary: response.data.data?.summary || {},
        salesTrend: response.data.data?.salesTrend || [],
        topProducts: response.data.data?.topProducts || [],
      });
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Unable to load sales report."
      );
    } finally {
      setLoading(false);
    }
  }, [startDate, endDate]);

  useEffect(() => {
    fetchReport();
  }, [fetchReport]);

  const formatAmount = (amount) =>
    Number(amount || 0).toLocaleString("en-IN", {
      style: "currency",
      currency: "INR",
      maximumFractionDigits: 2,
    });

  const formatDate = (item) => {
    const date = new Date(
      item._id.year,
      item._id.month - 1,
      item._id.day
    );

    return date.toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "short",
    });
  };

  const maxRevenue = useMemo(() => {
    return Math.max(
      ...report.salesTrend.map((item) => item.revenue || 0),
      1
    );
  }, [report.salesTrend]);

  const exportCSV = () => {
    const rows = [
      ["AquaMart Sales Report"],
      ["Start Date", startDate || "All"],
      ["End Date", endDate || "All"],
      [],
      ["Summary"],
      ["Total Orders", report.summary.totalOrders || 0],
      ["Paid Orders", report.summary.paidOrders || 0],
      ["Pending Payments", report.summary.pendingPayments || 0],
      ["Failed Payments", report.summary.failedPayments || 0],
      ["Total Revenue", report.summary.totalRevenue || 0],
      [],
      ["Daily Sales"],
      ["Date", "Orders", "Revenue"],
      ...report.salesTrend.map((item) => [
        formatDate(item),
        item.orders,
        item.revenue,
      ]),
      [],
      ["Top Products"],
      ["Product", "Quantity Sold", "Revenue"],
      ...report.topProducts.map((item) => [
        item.productName,
        item.quantitySold,
        item.revenue,
      ]),
    ];

    const csv = rows
      .map((row) =>
        row
          .map((cell) => {
            const value = String(cell ?? "");
            return `"${value.replace(/"/g, '""')}"`;
          })
          .join(",")
      )
      .join("\n");

    const blob = new Blob(["\uFEFF" + csv], {
      type: "text/csv;charset=utf-8;",
    });

    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");

    link.href = url;
    link.download = "aquamart-sales-report.csv";
    link.click();

    URL.revokeObjectURL(url);
  };

  const summaryCards = [
    {
      title: "Total Revenue",
      value: formatAmount(report.summary.totalRevenue),
      icon: "₹",
      description: "Successfully paid orders",
    },
    {
      title: "Total Orders",
      value: report.summary.totalOrders ?? 0,
      icon: "🛒",
      description: "Orders in selected period",
    },
    {
      title: "Paid Orders",
      value: report.summary.paidOrders ?? 0,
      icon: "✓",
      description: "Successfully paid",
    },
    {
      title: "Pending Payments",
      value: report.summary.pendingPayments ?? 0,
      icon: "⏳",
      description: "Awaiting payment",
    },
    {
      title: "Failed Payments",
      value: report.summary.failedPayments ?? 0,
      icon: "!",
      description: "Payment not completed",
    },
  ];

  return (
    <main className="admin-reports">
      <div className="reports-header">
        <div>
          <span className="reports-eyebrow">
            AQUAMART ANALYTICS
          </span>
          <h1>Reports & Analytics</h1>
          <p>
            Track sales performance and monitor your store revenue.
          </p>
        </div>

        <button
          type="button"
          className="reports-export-btn"
          onClick={exportCSV}
          disabled={loading || Boolean(error)}
        >
          ↓ Export CSV
        </button>
      </div>

      <section className="reports-filters">
        <div className="reports-date-field">
          <label htmlFor="report-start-date">Start Date</label>
          <input
            id="report-start-date"
            type="date"
            value={startDate}
            max={endDate || undefined}
            onChange={(e) => setStartDate(e.target.value)}
          />
        </div>

        <div className="reports-date-field">
          <label htmlFor="report-end-date">End Date</label>
          <input
            id="report-end-date"
            type="date"
            value={endDate}
            min={startDate || undefined}
            onChange={(e) => setEndDate(e.target.value)}
          />
        </div>

        <button
          type="button"
          className="reports-apply-btn"
          onClick={fetchReport}
          disabled={loading}
        >
          {loading ? "Loading..." : "Apply Filter"}
        </button>

        <button
          type="button"
          className="reports-reset-btn"
          onClick={() => {
            setStartDate("");
            setEndDate("");
          }}
        >
          Reset
        </button>
      </section>

      {error && (
        <div className="reports-error">
          {error}
          <button type="button" onClick={fetchReport}>
            Retry
          </button>
        </div>
      )}

      {loading ? (
        <div className="reports-loading">
          Loading sales reports...
        </div>
      ) : !error ? (
        <>
          <section className="reports-summary-grid">
            {summaryCards.map((card) => (
              <article
                className="reports-summary-card"
                key={card.title}
              >
                <div className="reports-card-top">
                  <span>{card.title}</span>
                  <span className="reports-card-icon">
                    {card.icon}
                  </span>
                </div>

                <h2>{card.value}</h2>
                <small>{card.description}</small>
              </article>
            ))}
          </section>

          <section className="reports-panel">
            <div className="reports-panel-header">
              <div>
                <h2>Daily Sales Overview</h2>
                <p>Revenue from successfully paid orders.</p>
              </div>
            </div>

            {report.salesTrend.length === 0 ? (
              <div className="reports-empty">
                No sales data available for this period.
              </div>
            ) : (
              <div className="sales-chart">
                {report.salesTrend.map((item, index) => (
                  <div
                    className="sales-chart-column"
                    key={`${item._id.year}-${item._id.month}-${item._id.day}`}
                    title={`${formatDate(item)}: ${formatAmount(item.revenue)}`}
                  >
                    <strong className="sales-chart-value">
                      {formatAmount(item.revenue)}
                    </strong>

                    <div className="sales-chart-bar-area">
                      <div
                        className="sales-chart-bar"
                        style={{
                          height: `${Math.max(
                            (item.revenue / maxRevenue) * 100,
                            2
                          )}%`,
                        }}
                      />
                    </div>

                    <span>{formatDate(item)}</span>
                    <small>{item.orders} orders</small>
                  </div>
                ))}
              </div>
            )}
          </section>

          <section className="reports-panel">
            <div className="reports-panel-header">
              <div>
                <h2>Best-Selling Products</h2>
                <p>Top 5 products based on paid order quantities.</p>
              </div>
            </div>

            {report.topProducts.length === 0 ? (
              <div className="reports-empty">
                No product sales available.
              </div>
            ) : (
              <div className="reports-table-wrapper">
                <table>
                  <thead>
                    <tr>
                      <th>#</th>
                      <th>Product Name</th>
                      <th>Quantity Sold</th>
                      <th>Revenue</th>
                    </tr>
                  </thead>

                  <tbody>
                    {report.topProducts.map((product, index) => (
                      <tr key={product.productName}>
                        <td>{index + 1}</td>
                        <td>
                          <strong>{product.productName}</strong>
                        </td>
                        <td>{product.quantitySold}</td>
                        <td>
                          <strong>
                            {formatAmount(product.revenue)}
                          </strong>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </>
      ) : null}
    </main>
  );
}

export default AdminReports;
