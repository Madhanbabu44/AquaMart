import { useEffect, useState } from "react";
import {
  Alert,
  Box,
  Button,
  Chip,
  Container,
  MenuItem,
  Paper,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  TextField,
  Typography,
} from "@mui/material";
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
  const [updatingId, setUpdatingId] = useState("");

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
      setUpdatingId(orderId);
      setError("");
      setMessage("");
      const response = await api.patch(`/orders/admin/${orderId}/status`, { orderStatus });
      const updatedOrder = response.data.data.order;
      setOrders((previous) =>
        previous.map((order) =>
          order._id === updatedOrder._id ? { ...order, ...updatedOrder } : order
        )
      );
      setMessage(`Order status updated to ${orderStatus}.`);
    } catch (err) {
      setError(err.response?.data?.message || "Status update failed.");
    } finally {
      setUpdatingId("");
    }
  };

  const collectCodPayment = async (orderId) => {
    const confirmed = window.confirm(
      "Confirm that cash payment has been received for this delivered order?"
    );
    if (!confirmed) return;

    try {
      setUpdatingId(orderId);
      setError("");
      setMessage("");
      const response = await api.patch(`/orders/admin/${orderId}/collect-cod`);
      const updatedOrder = response.data.data.order;
      setOrders((previous) =>
        previous.map((order) =>
          order._id === updatedOrder._id ? { ...order, ...updatedOrder } : order
        )
      );
      setMessage("COD payment marked as received.");
    } catch (err) {
      setError(err.response?.data?.message || "Unable to update COD payment.");
    } finally {
      setUpdatingId("");
    }
  };

  const statusColor = (status) => {
    if (status === "Delivered" || status === "Paid") return "success";
    if (status === "Cancelled" || status === "Failed") return "error";
    if (status === "Pending") return "warning";
    return "primary";
  };

  return (
    <Container maxWidth="xl" sx={{ py: 4 }}>
      <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 2, mb: 3, flexWrap: "wrap" }}>
        <Box>
          <Typography sx={{ color: "primary.main", fontSize: 10, fontWeight: 800, letterSpacing: 1.8 }}>AQUAMART ADMIN</Typography>
          <Typography component="h1" sx={{ mt: 0.75, fontSize: { xs: 26, md: 32 }, fontWeight: 900 }}>Order Management</Typography>
          <Typography sx={{ mt: 0.5, color: "text.secondary" }}>View customer orders and manage their status.</Typography>
        </Box>
        <TextField select label="Filter orders" value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)} sx={{ minWidth: 180 }}>
          <MenuItem value="">All Orders</MenuItem>
          {["Pending", "Confirmed", "Processing", "Shipped", "Delivered", "Cancelled"].map((status) => (
            <MenuItem value={status} key={status}>{status}</MenuItem>
          ))}
        </TextField>
      </Box>

      {message && <Alert severity="success" sx={{ mb: 2 }}>{message}</Alert>}
      {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}

      <Paper elevation={0} sx={{ border: "1px solid", borderColor: "divider", borderRadius: 3, overflow: "hidden" }}>
        {loading ? (
          <Typography align="center" sx={{ py: 5 }}>Loading orders...</Typography>
        ) : orders.length === 0 ? (
          <Typography align="center" sx={{ py: 5, color: "text.secondary" }}>No orders found.</Typography>
        ) : (
          <TableContainer sx={{ overflowX: "auto" }}>
            <Table sx={{ minWidth: 980 }}>
              <TableHead>
                <TableRow>{["Order", "Customer", "Date", "Amount", "Payment Method", "Payment Status", "Order Status", "Action"].map((heading) => <TableCell key={heading} sx={{ fontWeight: 800 }}>{heading}</TableCell>)}</TableRow>
              </TableHead>
              <TableBody>
                {orders.map((order) => {
                  const followingStatus = nextStatus[order.orderStatus];
                  const isCod = order.paymentMethod === "COD";
                  const canCollectCod =
                    isCod && order.orderStatus === "Delivered" && order.paymentStatus === "Pending";
                  const canUpdateStatus =
                    Boolean(followingStatus) &&
                    (followingStatus !== "Processing" || isCod || order.paymentStatus === "Paid");

                  return (
                    <TableRow key={order._id} hover>
                      <TableCell sx={{ fontWeight: 800 }}>{order.orderReference}</TableCell>
                      <TableCell>
                        <Typography sx={{ fontWeight: 700 }}>{order.user?.name || "Customer"}</Typography>
                        <Typography variant="caption" color="text.secondary">{order.user?.email}</Typography>
                      </TableCell>
                      <TableCell>{new Date(order.createdAt).toLocaleDateString("en-IN")}</TableCell>
                      <TableCell>₹{Number(order.totalAmount).toFixed(2)}</TableCell>
                      <TableCell>{isCod ? "Cash on Delivery" : "Online"}</TableCell>
                      <TableCell><Chip size="small" color={statusColor(order.paymentStatus)} label={order.paymentStatus} /></TableCell>
                      <TableCell><Chip size="small" color={statusColor(order.orderStatus)} label={order.orderStatus} /></TableCell>
                      <TableCell>
                        {canCollectCod ? (
                          <Button size="small" variant="contained" disabled={updatingId === order._id} onClick={() => collectCodPayment(order._id)}>
                            {updatingId === order._id ? "Updating..." : "Mark COD Paid"}
                          </Button>
                        ) : canUpdateStatus ? (
                          <Button size="small" variant="contained" disabled={updatingId === order._id} onClick={() => updateStatus(order._id, followingStatus)}>
                            {updatingId === order._id ? "Updating..." : `Mark ${followingStatus}`}
                          </Button>
                        ) : (
                          <Typography variant="body2" color="text.secondary">No action</Typography>
                        )}
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </TableContainer>
        )}
      </Paper>
    </Container>
  );
}

export default AdminOrders;
