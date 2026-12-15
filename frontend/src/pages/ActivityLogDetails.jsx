
import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import api from "../services/api";

function ActivityLogDetails() {
  const { id } = useParams();

  const [log, setLog] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let isMounted = true;

    const fetchLog = async () => {
      try {
        setLoading(true);
        setError("");

        const response = await api.get(`/activity-logs/${id}`);

        const result = response.data.data;

        if (isMounted) {
          setLog(result?.log || result);
        }
      } catch (err) {
        if (isMounted) {
          setError(
            err.response?.data?.message ||
            "Unable to load activity details."
          );
        }
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    };

    fetchLog();

    return () => {
      isMounted = false;
    };
  }, [id]);

  const formatDate = (date) => {
    if (!date) return "-";

    return new Date(date).toLocaleString("en-IN", {
      day: "2-digit",
      month: "long",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
    });
  };

  const getActionLabel = (action) => {
    return (
      action
        ?.replaceAll("_", " ")
        .toLowerCase()
        .replace(/\b\w/g, (char) => char.toUpperCase()) ||
      "Activity"
    );
  };

  if (loading) {
    return (
      <div className="activity-detail-message">
        Loading activity details...
      </div>
    );
  }

  if (error || !log) {
    return (
      <div className="activity-detail-page">
        <div className="activity-detail-error">
          {error || "Activity not found."}
        </div>

        <Link to="/admin/activity-logs">
          Back to Activity Logs
        </Link>
      </div>
    );
  }

  return (
    <div className="activity-detail-page">

      {/* HEADER */}
      <div className="activity-detail-header">
        <Link
          to="/admin/activity-logs"
          className="activity-back-link"
        >
          ← Back to Activity Logs
        </Link>

        <h1>Activity Details</h1>

        <p>Complete audit information for this activity.</p>
      </div>

      {/* DETAILS CARD */}
      <div className="activity-detail-card">

        <div className="activity-detail-title">
          <div>
            <span className="activity-detail-label">
              ACTIVITY ACTION
            </span>

            <h2>{getActionLabel(log.action)}</h2>

            <p>{log.description}</p>
          </div>

          <span
            className={`activity-module module-${log.module || "system"}`}
          >
            {log.module || "system"}
          </span>
        </div>

        <div className="activity-detail-divider" />

        {/* ADMIN INFORMATION */}
        <h3>Administrator Information</h3>

        <div className="activity-detail-grid">

          <div className="activity-detail-item">
            <span>Admin Name</span>
            <strong>{log.user?.name || "Unknown User"}</strong>
          </div>

          <div className="activity-detail-item">
            <span>Email Address</span>
            <strong>{log.user?.email || "-"}</strong>
          </div>

          <div className="activity-detail-item">
            <span>Role</span>
            <strong>{log.user?.role || "-"}</strong>
          </div>

          <div className="activity-detail-item">
            <span>User ID</span>
            <strong className="activity-mono">
              {log.user?._id || "-"}
            </strong>
          </div>

        </div>

        <div className="activity-detail-divider" />

        {/* TARGET INFORMATION */}
        <h3>Target Information</h3>

        <div className="activity-detail-grid">

          <div className="activity-detail-item">
            <span>Target Name</span>
            <strong>{log.targetName || "-"}</strong>
          </div>

          <div className="activity-detail-item">
            <span>Target ID</span>
            <strong className="activity-mono">
              {log.targetId || "-"}
            </strong>
          </div>

          <div className="activity-detail-item">
            <span>Module</span>
            <strong>{log.module || "-"}</strong>
          </div>

          <div className="activity-detail-item">
            <span>Action</span>
            <strong>{log.action || "-"}</strong>
          </div>

          <div className="activity-detail-item">
            <span>IP Address</span>
            <strong>{log.ipAddress || "-"}</strong>
          </div>

        </div>

        <div className="activity-detail-divider" />

        {/* TIMESTAMP */}
        <h3>Activity Timestamp</h3>

        <div className="activity-detail-grid">

          <div className="activity-detail-item">
            <span>Created At</span>
            <strong>{formatDate(log.createdAt)}</strong>
          </div>

          <div className="activity-detail-item">
            <span>Last Updated</span>
            <strong>{formatDate(log.updatedAt)}</strong>
          </div>

        </div>

      </div>
    </div>
  );
}

export default ActivityLogDetails;
