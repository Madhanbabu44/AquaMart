import { useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Badge,
  Box,
  Button,
  Divider,
  IconButton,
  List,
  ListItemButton,
  ListItemIcon,
  ListItemText,
  Paper,
  Popover,
  Typography,
} from "@mui/material";
import {
  CreditCard,
  DeleteOutlineOutlined,
  Inventory2,
  NotificationsNone,
  ShoppingBag,
  LocalShipping,
} from "@mui/icons-material";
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
  const [anchorEl, setAnchorEl] = useState(null);
  const isOpen = Boolean(anchorEl);

  const handleNotificationClick = async (notification) => {
    try {
      if (!notification.isRead) await markAsRead(notification._id);
      setAnchorEl(null);
      if (notification.link) navigate(notification.link);
    } catch {
      // Keep the notification panel open if marking as read fails.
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
      order: ShoppingBag,
      payment: CreditCard,
      shipping: LocalShipping,
      stock: Inventory2,
      system: NotificationsNone,
    };
    return icons[type] || NotificationsNone;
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
    <>
      <IconButton
        aria-label="Notifications"
        aria-expanded={isOpen}
        onClick={(event) => setAnchorEl(isOpen ? null : event.currentTarget)}
        sx={{ color: "text.primary" }}
      >
        <Badge badgeContent={unreadCount > 99 ? "99+" : unreadCount} color="error">
          <NotificationsNone />
        </Badge>
      </IconButton>

      <Popover
        open={isOpen}
        anchorEl={anchorEl}
        onClose={() => setAnchorEl(null)}
        anchorOrigin={{ vertical: "bottom", horizontal: "right" }}
        transformOrigin={{ vertical: "top", horizontal: "right" }}
        slotProps={{ paper: { sx: { mt: 1, width: { xs: "calc(100vw - 32px)", sm: 390 }, maxWidth: 390, borderRadius: 2.5 } } }}
      >
        <Paper elevation={0}>
          <Box sx={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 1, p: 2 }}>
            <Box>
              <Typography component="h2" sx={{ fontWeight: 900 }}>Notifications</Typography>
              <Typography variant="caption" color="text.secondary">{unreadCount} unread messages</Typography>
            </Box>
            {unreadCount > 0 && (
              <Button size="small" onClick={handleMarkAllRead}>Mark all read</Button>
            )}
          </Box>
          <Divider />
          <List disablePadding sx={{ maxHeight: 420, overflowY: "auto" }}>
            {loading && notifications.length === 0 ? (
              <Typography align="center" sx={{ p: 4, color: "text.secondary" }}>Loading notifications...</Typography>
            ) : notifications.length === 0 ? (
              <Box sx={{ py: 4, px: 2, textAlign: "center" }}>
                <NotificationsNone color="disabled" />
                <Typography sx={{ mt: 1, fontWeight: 800 }}>No notifications</Typography>
                <Typography variant="body2" color="text.secondary">You are all caught up!</Typography>
              </Box>
            ) : (
              notifications.map((notification) => {
                const NotificationIcon = getNotificationIcon(notification.type);
                return (
                  <ListItemButton
                    key={notification._id}
                    component="div"
                    role="button"
                    tabIndex={0}
                    onClick={() => handleNotificationClick(notification)}
                    onKeyDown={(event) => {
                      if (event.key === "Enter" || event.key === " ") {
                        event.preventDefault();
                        handleNotificationClick(notification);
                      }
                    }}
                    sx={{ alignItems: "flex-start", gap: 1, bgcolor: notification.isRead ? "transparent" : "rgba(8,125,114,.06)" }}
                  >
                    <ListItemIcon sx={{ minWidth: 36, mt: 0.5, color: "primary.main" }}>
                      <NotificationIcon fontSize="small" />
                    </ListItemIcon>
                    <ListItemText
                      primary={
                        <Box sx={{ display: "flex", alignItems: "center", gap: 0.75 }}>
                          <Typography component="span" sx={{ fontSize: 14, fontWeight: 800 }}>{notification.title}</Typography>
                          {!notification.isRead && <Box sx={{ width: 7, height: 7, borderRadius: "50%", bgcolor: "primary.main", flexShrink: 0 }} />}
                        </Box>
                      }
                      secondary={
                        <>
                          <Typography component="span" variant="body2" sx={{ display: "block", mt: 0.25, color: "text.secondary" }}>
                            {notification.message}
                          </Typography>
                          <Typography component="span" variant="caption" sx={{ display: "block", mt: 0.5, color: "text.disabled" }}>
                            {formatDate(notification.createdAt)}
                          </Typography>
                        </>
                      }
                    />
                    <IconButton
                      size="small"
                      aria-label="Delete notification"
                      title="Delete notification"
                      onClick={(event) => handleDelete(event, notification._id)}
                      sx={{ mt: 0.25 }}
                    >
                      <DeleteOutlineOutlined fontSize="small" />
                    </IconButton>
                  </ListItemButton>
                );
              })
            )}
          </List>
          <Divider />
          <Box sx={{ display: "flex", justifyContent: "flex-end", p: 1 }}>
            <Button size="small" onClick={() => setAnchorEl(null)}>Close</Button>
          </Box>
        </Paper>
      </Popover>
    </>
  );
}

export default NotificationBell;
