import { Link, useLocation } from "react-router-dom";
import { FiCheck } from "react-icons/fi";
import { Avatar, Box, Button, Container, Divider, Paper, Typography } from "@mui/material";

function OrderSuccess() {
  const location = useLocation();

  let order = location.state?.order;
  if (!order) {
    try {
      const saved = sessionStorage.getItem("aquamart_last_order");
      order = saved ? JSON.parse(saved) : null;
    } catch {
      order = null;
    }
  }

  return (
    <Container maxWidth="sm" sx={{ py: { xs: 6, md: 10 } }}>
      <Paper elevation={0} sx={{ p: { xs: 3, md: 5 }, textAlign: "center", border: "1px solid", borderColor: "divider", borderRadius: 4 }}>
        <Avatar sx={{ width: 72, height: 72, mx: "auto", mb: 2, bgcolor: "#e0f3e8", color: "success.main" }}><FiCheck size={34} /></Avatar>
        <Typography sx={{ color: "primary.main", fontWeight: 800, letterSpacing: 1.8, fontSize: 10 }}>ORDER CONFIRMATION</Typography>
        <Typography component="h1" sx={{ mt: 1.5, mb: 1, fontSize: { xs: 26, md: 32 }, fontWeight: 900 }}>Your Order Has Been Placed!</Typography>
        <Typography color="text.secondary">Thank you for shopping with AquaMart. Your order was created successfully.</Typography>
        {order && (
          <Box sx={{ mt: 3, textAlign: "left", bgcolor: "#f7faf8", borderRadius: 2, p: 2.5 }}>
            {[["Order Reference", order.orderReference], ["Order Amount", `₹${Number(order.totalAmount).toFixed(2)}`], ["Payment Status", order.paymentStatus]].map(([label, value]) => (
              <Box key={label}><Box sx={{ display: "flex", justifyContent: "space-between", py: 1 }}><Typography color="text.secondary" fontSize={13}>{label}</Typography><Typography fontWeight={900} fontSize={13}>{value}</Typography></Box><Divider /></Box>
            ))}
          </Box>
        )}
        <Button component={Link} to="/shop" variant="contained" size="large" sx={{ mt: 3 }}>Continue Shopping</Button>
      </Paper>
    </Container>
  );
}

export default OrderSuccess;