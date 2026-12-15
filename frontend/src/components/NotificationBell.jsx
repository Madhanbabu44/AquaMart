
import { useState } from "react";
import { useNavigate } from "react-router-dom";

import { useNotifications } from "../context/NotificationContext";

function NotificationBell() {
  const navigate = useNavigate();

  const {
    notifications,
    unreadCount,
    loading,
    markAsRead,
    markAllAsRead,
    deleteNotification,
  } = useNotifications();

  const [isOpen, setIsOpen] = useState(false);

  const handleNotificationClick = async (notification) => {
    try {
      if (!notification.isRead) {
        await markAsRead(notification._id);
      }

      setIsOpen(false);

      if (notification.link) {
        navigate(notification.link);
      }
    } catch {
      // Keep the dropdown open if marking as read fails.
    }
  };

  const handleMarkAllRead = async () => {
    try {
      await markAllAsRead();
    } catch {
      // Context logs the error.
    }
  };

  const handleDelete = async (event, notificationId) => {
    event.stopPropagation();

    try {
      await deleteNotification(notificationId);
    } catch {
      // Context logs the error.
    }
  };

  const getNotificationIcon = (type) => {
    const icons = {
      order: "🛒",
      payment: "💳",
      shipping: "🚚",
      stock: "📦",
      system: "🔔",
    };

    return icons[type] || "🔔";
  };

  const formatDate = (date) => {
    if (!date) return "";

    return new Date(date).toLocaleString("en-IN", {
      day: "numeric",
      month: "short",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  return (
    <div className="notification-wrapper">
      <button
        type="button"
        className="notification-bell"
        onClick={() => setIsOpen((previous) => !previous)}
        aria-label="Notifications"
        aria-expanded={isOpen}
      >
        <span className="notification-bell-icon">🔔</span>

        {unreadCount > 0 && (
          <span className="notification-count">
            {unreadCount > 99 ? "99+" : unreadCount}
          </span>
        )}
      </button>

      {isOpen && (
        <>
          <div
            className="notification-backdrop"
            onClick={() => setIsOpen(false)}
          />

          <div className="notification-dropdown">
            <div className="notification-header">
              <div>
                <h3>Notifications</h3>
                <span>
                  {unreadCount} unread messages
                </span>
              </div>

              {unreadCount > 0 && (
                <button
                  type="button"
                  className="mark-all-btn"
                  onClick={handleMarkAllRead}
                >
                  Mark all read
                </button>
              )}
            </div>

            <div className="notification-list">
              {loading && notifications.length === 0 ? (
                <div className="notification-empty">
                  Loading notifications...
                </div>
              ) : notifications.length === 0 ? (
                <div className="notification-empty">
                  <span>🔔</span>
                  <h4>No notifications</h4>
                  <p>
                    You are all caught up!
                  </p>
                </div>
              ) : (
                notifications.map((notification) => (
                  <div
                    key={notification._id}
                    className={`notification-item ${
                      !notification.isRead ? "unread" : ""
                    }`}
                    onClick={() =>
                      handleNotificationClick(notification)
                    }
                    role="button"
                    tabIndex={0}
                    onKeyDown={(event) => {
                      if (event.key === "Enter") {
                        handleNotificationClick(notification);
                      }
                    }}
                  >
                    <div className="notification-item-icon">
                      {getNotificationIcon(notification.type)}
                    </div>

                    <div className="notification-item-content">
                      <div className="notification-item-title">
                        <h4>{notification.title}</h4>

                        {!notification.isRead && (
                          <span className="unread-dot" />
                        )}
                      </div>

                      <p>{notification.message}</p>

                      <span className="notification-date">
                        {formatDate(notification.createdAt)}
                      </span>
                    </div>

                    <button
                      type="button"
                      className="notification-delete"
                      title="Delete notification"
                      onClick={(event) =>
                        handleDelete(event, notification._id)
                      }
                    >
                      ×
                    </button>
                  </div>
                ))
              )}
            </div>

            <div className="notification-footer">
              <button
                type="button"
                onClick={() => setIsOpen(false)}
              >
                Close
              </button>
            </div>
          </div>
        </>
      )}
    </div>
  );
}

export default NotificationBell;
