
import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api from "../services/api";

function AdminActivityLogs() {
  const [logs, setLogs] = useState([]);

  const [pagination, setPagination] = useState({
    currentPage: 1,
    totalPages: 1,
    totalLogs: 0,
  });

  const [filters, setFilters] = useState({
    module: "",
    startDate: "",
    endDate: "",
  });

  const [appliedFilters, setAppliedFilters] = useState({
    module: "",
    startDate: "",
    endDate: "",
  });

  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // FETCH ACTIVITY LOGS
  const fetchLogs = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const params = {
        page,
        limit: 10,
      };

      Object.entries(appliedFilters).forEach(([key, value]) => {
        if (value) params[key] = value;
      });

      const response = await api.get("/activity-logs", {
        params,
      });

      const result = response.data.data;

      setLogs(result?.logs || []);

      setPagination(
        result?.pagination || {
          currentPage: 1,
          totalPages: 1,
          totalLogs: 0,
        }
      );
    } catch (err) {
      setError(
        err.response?.data?.message ||
        "Unable to load activity logs"
      );
    } finally {
      setLoading(false);
    }
  }, [page, appliedFilters]);

  useEffect(() => {
    fetchLogs();
  }, [fetchLogs]);

  // FILTER CHANGE
  const handleFilterChange = (e) => {
    const { name, value } = e.target;

    setFilters((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  // APPLY FILTERS
  const handleApplyFilters = (e) => {
    e.preventDefault();

    if (
      filters.startDate &&
      filters.endDate &&
      filters.startDate > filters.endDate
    ) {
      setError("Start date cannot be after end date.");
      return;
    }

    setError("");
    setPage(1);
    setAppliedFilters({ ...filters });
  };

  // RESET FILTERS
  const handleResetFilters = () => {
    const emptyFilters = {
      module: "",
      startDate: "",
      endDate: "",
    };

    setFilters(emptyFilters);
    setAppliedFilters(emptyFilters);
    setPage(1);
    setError("");
  };

  // FORMAT DATE
  const formatDate = (date) => {
    if (!date) return "-";

    return new Date(date).toLocaleString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  // MODULE CLASS
  const getModuleClass = (module) => {
    return `activity-module module-${module || "system"}`;
  };

  // ACTION LABEL
  const getActionLabel = (action) => {
    return (
      action
        ?.replaceAll("_", " ")
        .toLowerCase()
        .replace(/\b\w/g, (char) => char.toUpperCase()) ||
      "Activity"
    );
  };

  return (
    <div className="activity-page">

      {/* HEADER */}
      <div className="activity-header">
        <div>
          <span className="activity-eyebrow">
            ADMINISTRATION
          </span>

          <h1>Activity Logs</h1>

          <p>
            Monitor and review administrative activities
            across your AquaMart platform.
          </p>
        </div>

        <button
          type="button"
          className="activity-refresh-btn"
          onClick={fetchLogs}
          disabled={loading}
        >
          ↻ Refresh
        </button>
      </div>

      {/* SUMMARY */}
      <div className="activity-summary">

        <div className="activity-summary-card">
          <span>Total Activities</span>
          <h2>{pagination.totalLogs || 0}</h2>
        </div>

        <div className="activity-summary-card">
          <span>Current Page</span>
          <h2>{pagination.currentPage || 1}</h2>
        </div>

        <div className="activity-summary-card">
          <span>Total Pages</span>
          <h2>{pagination.totalPages || 1}</h2>
        </div>

      </div>

      {/* FILTERS */}
      <form
        className="activity-filter-card"
        onSubmit={handleApplyFilters}
      >
        <div className="activity-filter-heading">
          <div>
            <h3>Filter Activities</h3>
            <p>Find activities by module and date.</p>
          </div>
        </div>

        <div className="activity-filter-fields">

          <div className="activity-field">
            <label htmlFor="activity-module">Module</label>

            <select
              id="activity-module"
              name="module"
              value={filters.module}
              onChange={handleFilterChange}
            >
              <option value="">All Modules</option>
              <option value="product">Product</option>
              <option value="category">Category</option>
              <option value="order">Order</option>
              <option value="inventory">Inventory</option>
              <option value="user">User</option>
              <option value="system">System</option>
            </select>
          </div>

          <div className="activity-field">
            <label htmlFor="activity-start-date">Start Date</label>

            <input
              id="activity-start-date"
              type="date"
              name="startDate"
              value={filters.startDate}
              onChange={handleFilterChange}
            />
          </div>

          <div className="activity-field">
            <label htmlFor="activity-end-date">End Date</label>

            <input
              id="activity-end-date"
              type="date"
              name="endDate"
              value={filters.endDate}
              min={filters.startDate || undefined}
              onChange={handleFilterChange}
            />
          </div>

          <div className="activity-filter-actions">
            <button
              type="submit"
              className="activity-apply-btn"
              disabled={loading}
            >
              Apply Filters
            </button>

            <button
              type="button"
              className="activity-reset-btn"
              onClick={handleResetFilters}
            >
              Reset
            </button>
          </div>

        </div>
      </form>

      {/* ACTIVITY TABLE */}
      <div className="activity-table-card">

        <div className="activity-table-heading">
          <div>
            <h3>Recent Activities</h3>

            <p>
              Showing {logs.length} activities on this page
            </p>
          </div>
        </div>

        {error && (
          <div className="activity-error">
            {error}
          </div>
        )}

        {loading ? (
          <div className="activity-message">
            Loading activities...
          </div>
        ) : logs.length === 0 ? (
          <div className="activity-message">
            No activity logs found.
          </div>
        ) : (
          <div className="activity-table-wrapper">
            <table className="activity-table">

              <thead>
                <tr>
                  <th>Activity</th>
                  <th>Admin</th>
                  <th>Module</th>
                  <th>Target</th>
                  <th>IP Address</th>
                  <th>Date & Time</th>
                </tr>
              </thead>

              <tbody>
                {logs.map((log) => (
                  <tr key={log._id}>

                    <td>
                      <div className="activity-action">
                        <Link
                          to={`/admin/activity-logs/${log._id}`}
                          className="activity-detail-link"
                        >
                          {getActionLabel(log.action)}
                        </Link>

                        <span>{log.description}</span>
                      </div>
                    </td>

                    <td>
                      <div className="activity-user">
                        <strong>
                          {log.user?.name || "Unknown User"}
                        </strong>

                        <span>
                          {log.user?.email || "-"}
                        </span>
                      </div>
                    </td>

                    <td>
                      <span
                        className={getModuleClass(log.module)}
                      >
                        {log.module || "system"}
                      </span>
                    </td>

                    <td>
                      {log.targetName || "-"}
                    </td>

                    <td>
                      {log.ipAddress || "-"}
                    </td>

                    <td>
                      <span className="activity-date">
                        {formatDate(log.createdAt)}
                      </span>
                    </td>

                  </tr>
                ))}
              </tbody>

            </table>
          </div>
        )}

        {/* PAGINATION */}
        {!loading && logs.length > 0 && (
          <div className="activity-pagination">

            <span>
              Page {pagination.currentPage || page} of{" "}
              {pagination.totalPages || 1}
            </span>

            <div>
              <button
                type="button"
                onClick={() =>
                  setPage((prev) => Math.max(1, prev - 1))
                }
                disabled={page <= 1}
              >
                Previous
              </button>

              <button
                type="button"
                onClick={() => setPage((prev) => prev + 1)}
                disabled={
                  page >= (pagination.totalPages || 1)
                }
              >
                Next
              </button>
            </div>

          </div>
        )}

      </div>
    </div>
  );
}

export default AdminActivityLogs;
