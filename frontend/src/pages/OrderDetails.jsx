import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import {
  Alert,
  Box,
  Button,
  Chip,
  Container,
  Divider,
  Grid,
  Paper,
  Step,
  StepLabel,
  Stepper,
  Typography,
} from "@mui/material";
import { ArrowBack } from "@mui/icons-material";
import api from "../services/api";

const trackingSteps = ["Pending", "Confirmed", "Processing", "Shipped", "Delivered"];

function OrderDetails() {
  const { id } = useParams();
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const fetchOrder = async () => {
    try {
      const response = await api.get(`/orders/my-orders/${id}`);
      setOrder(response.data.data.order);
      setError("");
    } catch (err) {
      setError(err.response?.data?.message || "Unable to load order.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchOrder();
  }, [id]);

  const handleCancel = async () => {
    const confirmed = window.confirm("Are you sure you want to cancel this order?");
    if (!confirmed) return;
    try {
      const response = await api.patch(`/orders/my-orders/${id}/cancel`);
      setOrder(response.data.data.order);
      setMessage("Order cancelled successfully.");
      setError("");
    } catch (err) {
      setError(err.response?.data?.message || "Unable to cancel order.");
    }
  };

  if (loading) {
    return <Container maxWidth="lg" sx={{ py: 6 }}><Typography align="center">Loading order...</Typography></Container>;
  }
  if (error && !order) {
    return <Container maxWidth="lg" sx={{ py: 4 }}><Alert severity="error">{error}</Alert></Container>;
  }
  if (!order) return null;

  const currentStep = trackingSteps.indexOf(order.orderStatus);
  const canCancel =
    ["Pending", "Confirmed"].includes(order.orderStatus) &&
    ["Pending", "Failed"].includes(order.paymentStatus);

  return (
    <Container maxWidth="lg" sx={{ py: { xs: 3, md: 5 } }}>
      <Button component={Link} to="/my-orders" startIcon={<ArrowBack />} sx={{ mb: 2 }}>Back to My Orders</Button>
      <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 2, mb: 3, flexWrap: "wrap" }}>
        <Box>
          <Typography sx={{ color: "primary.main", fontSize: 10, fontWeight: 800, letterSpacing: 1.8 }}>ORDER DETAILS</Typography>
          <Typography component="h1" sx={{ mt: 0.75, fontSize: { xs: 25, md: 32 }, fontWeight: 900 }}>{order.orderReference}</Typography>
          <Typography sx={{ mt: 0.5, color: "text.secondary" }}>Placed on {new Date(order.createdAt).toLocaleString("en-IN")}</Typography>
        </Box>
        <Chip color={order.orderStatus === "Delivered" ? "success" : order.orderStatus === "Cancelled" ? "error" : "primary"} label={order.orderStatus} />
      </Box>

      {message && <Alert severity="success" sx={{ mb: 2 }}>{message}</Alert>}
      {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}

      <Paper component="section" elevation={0} sx={{ p: { xs: 2, md: 3 }, mb: 3, border: "1px solid", borderColor: "divider", borderRadius: 3 }}>
        <Typography component="h2" sx={{ mb: 2, fontSize: 19, fontWeight: 900 }}>
          {order.orderStatus === "Cancelled" ? "Order Cancelled" : "Order Tracking"}
        </Typography>
        {order.orderStatus === "Cancelled" ? (
          <Typography color="text.secondary">This order has been cancelled.</Typography>
        ) : (
          <Stepper activeStep={currentStep} alternativeLabel sx={{ "& .MuiStepLabel-label": { fontSize: { xs: 10, sm: 13 } } }}>
            {trackingSteps.map((step) => <Step key={step}><StepLabel>{step}</StepLabel></Step>)}
          </Stepper>
        )}
      </Paper>

      <Grid container spacing={2}>
        <Grid size={{ xs: 12, md: 7 }}>
          <Paper component="section" elevation={0} sx={{ p: { xs: 2, md: 3 }, height: "100%", border: "1px solid", borderColor: "divider", borderRadius: 3 }}>
            <Typography component="h2" sx={{ mb: 2, fontSize: 19, fontWeight: 900 }}>Ordered Products</Typography>
            {order.items?.map((item, index) => (
              <Box key={`${item.product}-${index}`}>
                <Box sx={{ display: "flex", alignItems: "center", gap: 1.5, py: 1.5 }}>
                  <Box component="img" src={item.image || "https://placehold.co/90x90?text=Seafood"} alt={item.name} sx={{ width: 64, height: 64, borderRadius: 2, objectFit: "cover", bgcolor: "action.hover" }} />
                  <Box sx={{ flex: 1, minWidth: 0 }}>
                    <Typography sx={{ fontWeight: 800 }}>{item.name}</Typography>
                    <Typography variant="body2" color="text.secondary">{item.quantity} × ₹{Number(item.price).toFixed(2)} / {item.unit}</Typography>
                  </Box>
                  <Typography sx={{ fontWeight: 800, whiteSpace: "nowrap" }}>₹{Number(item.subtotal).toFixed(2)}</Typography>
                </Box>
                {index < order.items.length - 1 && <Divider />}
              </Box>
            ))}
            <Divider sx={{ my: 1.5 }} />
            <Box sx={{ display: "flex", justifyContent: "space-between" }}>
              <Typography fontWeight={900}>Total Amount</Typography>
              <Typography fontWeight={900}>₹{Number(order.totalAmount).toFixed(2)}</Typography>
            </Box>
            <Typography sx={{ mt: 1.5, color: "text.secondary" }}>
              Payment Status: <Box component="span" sx={{ color: "text.primary", fontWeight: 800 }}>{order.paymentStatus}</Box>
            </Typography>
          </Paper>
        </Grid>
        <Grid size={{ xs: 12, md: 5 }}>
          <Paper component="section" elevation={0} sx={{ p: { xs: 2, md: 3 }, height: "100%", border: "1px solid", borderColor: "divider", borderRadius: 3 }}>
            <Typography component="h2" sx={{ mb: 2, fontSize: 19, fontWeight: 900 }}>Delivery Address</Typography>
            <Typography sx={{ fontWeight: 800 }}>{order.deliveryAddress?.fullName}</Typography>
            <Typography>{order.deliveryAddress?.phone}</Typography>
            <Typography sx={{ mt: 1 }}>{order.deliveryAddress?.addressLine}</Typography>
            <Typography>{order.deliveryAddress?.city}, {order.deliveryAddress?.state}</Typography>
            <Typography>{order.deliveryAddress?.pincode}</Typography>
          </Paper>
        </Grid>
      </Grid>

      {canCancel && <Button color="error" variant="outlined" onClick={handleCancel} sx={{ mt: 2 }}>Cancel Order</Button>}
    </Container>
  );
}

export default OrderDetails;
