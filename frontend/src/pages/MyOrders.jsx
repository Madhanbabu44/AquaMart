
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";

import api from "../services/api";
import { Alert, Box, Button, Chip, Container, Grid, Paper, Typography } from "@mui/material";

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
      setError(
        err.response?.data?.message || "Unable to load orders."
      );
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

  if (loading) return <Typography align="center" sx={{ py: 10 }}>Loading orders...</Typography>;

  return (
    <Container maxWidth="xl" sx={{ py: { xs: 5, md: 8 }, minHeight: "70vh" }}>
      <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "center", mb: 4, flexWrap: "wrap", gap: 2 }}>
        <Box>
          <Typography sx={{ color: "primary.main", fontWeight: 800, letterSpacing: 1.8, fontSize: 10 }}>YOUR AQUAMART ACCOUNT</Typography>
          <Typography component="h1" sx={{ mt: 1, fontSize: { xs: 29, md: 38 }, fontWeight: 900 }}>My Orders</Typography>
        </Box>
        <Button component={Link} to="/shop" variant="outlined">Continue Shopping</Button>
      </Box>
      {error && <Alert severity="error" sx={{ mb: 3 }}>{error}</Alert>}
      {!orders.length && !error ? (
        <Paper elevation={0} sx={{ py: 8, textAlign: "center", border: "1px solid", borderColor: "divider", borderRadius: 3 }}>
          <Typography variant="h5" fontWeight={900}>No orders yet</Typography>
          <Typography sx={{ mt: 1, mb: 3, color: "text.secondary" }}>Your placed orders will appear here.</Typography>
          <Button component={Link} to="/shop" variant="contained">Explore Products</Button>
        </Paper>
      ) : (
        <Grid container spacing={2}>
          {orders.map((order) => (
            <Grid size={12} key={order._id}>
              <Paper elevation={0} sx={{ p: 3, border: "1px solid", borderColor: "divider", borderRadius: 3 }}>
                <Box sx={{ display: "flex", justifyContent: "space-between", mb: 2, gap: 2, flexWrap: "wrap" }}>
                  <Box><Typography sx={{ color: "text.secondary", fontSize: 10, fontWeight: 800 }}>ORDER REFERENCE</Typography><Typography variant="h6" fontWeight={900}>{order.orderReference}</Typography></Box>
                  <Chip label={order.orderStatus} color={order.orderStatus === "Delivered" ? "success" : order.orderStatus === "Cancelled" ? "error" : "warning"} />
                </Box>
                <Grid container spacing={2}>
                  {[["Date", formatDate(order.createdAt)], ["Items", `${order.items?.length || 0} products`], ["Total", `₹${Number(order.totalAmount).toFixed(2)}`], ["Payment", order.paymentMethod === "COD" ? "Cash on Delivery" : "Online"], ["Status", order.paymentStatus]].map(([label, value]) => (
                    <Grid size={{ xs: 6, sm: 4, md: 2.4 }} key={label}><Typography sx={{ color: "text.secondary", fontSize: 10, fontWeight: 800 }}>{label.toUpperCase()}</Typography><Typography sx={{ mt: 0.5, fontWeight: 800, fontSize: 13 }}>{value}</Typography></Grid>
                  ))}
                </Grid>
                <Box sx={{ mt: 2.5, pt: 2, borderTop: "1px solid", borderColor: "divider", display: "flex", justifyContent: "flex-end" }}>
                  <Button component={Link} to={`/orders/${order._id}`}>View Details</Button>
                </Box>
              </Paper>
            </Grid>
          ))}
        </Grid>
      )}
    </Container>
  );
}

export default MyOrders;
