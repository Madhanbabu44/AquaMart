import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  Alert, Box, Button, Container, Divider, Grid, IconButton,
  Paper, Stack, Typography,
} from "@mui/material";
import { Add, Remove, Delete, ArrowForward } from "@mui/icons-material";
import { useCart } from "../context/CartContext";

function Cart() {
  const { cart, loading, cartTotal, updateQuantity, removeItem } = useCart();
  const navigate = useNavigate();
  const [error, setError] = useState("");
  const [busyItem, setBusyItem] = useState("");

  const handleQuantity = async (productId, quantity) => {
    try {
      setError("");
      setBusyItem(productId);
      await updateQuantity(productId, quantity);
    } catch (err) {
      setError(err.response?.data?.message || "Unable to update quantity.");
    } finally {
      setBusyItem("");
    }
  };

  const handleRemove = async (productId) => {
    try {
      setError("");
      setBusyItem(productId);
      await removeItem(productId);
    } catch (err) {
      setError(err.response?.data?.message || "Unable to remove product.");
    } finally {
      setBusyItem("");
    }
  };

  if (loading) return <Typography align="center" sx={{ py: 10 }}>Loading your cart...</Typography>;

  return (
    <Container maxWidth="xl" sx={{ py: { xs: 5, md: 8 }, minHeight: "70vh" }}>
      <Box sx={{ mb: 4 }}>
        <Typography sx={{ color: "secondary.main", fontWeight: 800, letterSpacing: 1.8, fontSize: 10 }}>YOUR SHOPPING BAG</Typography>
        <Typography component="h1" sx={{ mt: 1, fontSize: { xs: 29, md: 40 }, fontWeight: 900 }}>Shopping Cart</Typography>
      </Box>
      {error && <Alert severity="error" sx={{ mb: 3 }}>{error}</Alert>}
      {cart.items.length === 0 ? (
        <Paper elevation={0} sx={{ py: 8, textAlign: "center", border: "1px solid", borderColor: "divider", borderRadius: 3 }}>
          <Typography variant="h5" fontWeight={900}>Your cart is empty</Typography>
          <Typography sx={{ mt: 1, mb: 3, color: "text.secondary" }}>Explore our fresh seafood collection.</Typography>
          <Button component={Link} to="/shop" variant="contained">Start Shopping</Button>
        </Paper>
      ) : (
        <Grid container spacing={3}>
          <Grid size={{ xs: 12, md: 8 }}>
            <Stack spacing={2}>
              {cart.items.map((item) => {
                const product = item.product;
                if (!product) return null;
                return (
                  <Paper key={product._id} elevation={0} sx={{ p: 2, display: "flex", alignItems: "center", gap: 2, border: "1px solid", borderColor: "divider", borderRadius: 3 }}>
                    <Box
                      component="img"
                      src={product.image}
                      alt={product.name}
                      onError={(e) => { e.currentTarget.src = "https://placehold.co/240x220?text=Fresh+Seafood"; }}
                      sx={{ width: { xs: 88, sm: 120 }, height: { xs: 88, sm: 110 }, borderRadius: 2, objectFit: "cover" }}
                    />
                    <Box sx={{ flex: 1, minWidth: 0 }}>
                      <Typography fontWeight={800}>{product.name}</Typography>
                      <Typography sx={{ mt: 0.5, color: "primary.main", fontWeight: 800 }}>₹{Number(product.price).toFixed(2)} / {product.unit}</Typography>
                      <Stack direction="row" alignItems="center" spacing={1} sx={{ mt: 1.5 }}>
                        <IconButton size="small" disabled={item.quantity <= 1 || busyItem === product._id} onClick={() => handleQuantity(product._id, item.quantity - 1)}><Remove /></IconButton>
                        <Typography sx={{ minWidth: 24, textAlign: "center", fontWeight: 800 }}>{item.quantity}</Typography>
                        <IconButton size="small" disabled={item.quantity >= product.stock || busyItem === product._id} onClick={() => handleQuantity(product._id, item.quantity + 1)}><Add /></IconButton>
                      </Stack>
                    </Box>
                    <Box sx={{ textAlign: "right" }}>
                      <Typography sx={{ fontWeight: 900 }}>₹{(Number(product.price) * item.quantity).toFixed(2)}</Typography>
                      <Button size="small" color="error" startIcon={<Delete />} disabled={busyItem === product._id} onClick={() => handleRemove(product._id)} sx={{ mt: 1 }}>Remove</Button>
                    </Box>
                  </Paper>
                );
              })}
            </Stack>
          </Grid>
          <Grid size={{ xs: 12, md: 4 }}>
            <Paper elevation={0} sx={{ p: 3, border: "1px solid", borderColor: "divider", borderRadius: 3, position: { md: "sticky" }, top: 100 }}>
              <Typography variant="h6" fontWeight={900}>Order Summary</Typography>
              <Stack spacing={1.5} sx={{ mt: 2 }}>
                <Box sx={{ display: "flex", justifyContent: "space-between" }}><Typography color="text.secondary">Subtotal</Typography><Typography fontWeight={800}>₹{cartTotal.toFixed(2)}</Typography></Box>
                <Divider />
                <Box sx={{ display: "flex", justifyContent: "space-between" }}><Typography fontWeight={900}>Estimated Total</Typography><Typography fontWeight={900} color="primary.main">₹{cartTotal.toFixed(2)}</Typography></Box>
              </Stack>
              <Button fullWidth variant="contained" size="large" endIcon={<ArrowForward />} onClick={() => navigate("/checkout")} sx={{ mt: 3 }}>Proceed to Checkout</Button>
              <Button component={Link} to="/shop" fullWidth sx={{ mt: 1 }}>Continue Shopping</Button>
            </Paper>
          </Grid>
        </Grid>
      )}
    </Container>
  );
}

export default Cart;
