
import { useEffect, useState } from "react";
import {
  Link,
  useNavigate,
  useParams,
} from "react-router-dom";

import api from "../services/api";
import { useCart } from "../context/CartContext";
import { useAuth } from "../context/AuthContext";
import { Alert, Box, Button, CircularProgress, Container, Grid, IconButton, Paper, Typography } from "@mui/material";
import { Add, Remove, ArrowBack } from "@mui/icons-material";

function ProductDetails() {
  const { id } = useParams();
  const navigate = useNavigate();

  const { addToCart } = useCart();
  const { user } = useAuth();

  const [product, setProduct] = useState(null);
  const [quantity, setQuantity] = useState(1);
  const [loading, setLoading] = useState(true);
  const [adding, setAdding] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  // Fetch product details
  useEffect(() => {
    const fetchProduct = async () => {
      try {
        setLoading(true);
        setError("");

        const response = await api.get(`/products/${id}`);
        setProduct(response.data.data);
        setQuantity(1);
      } catch (err) {
        setError(
          err.response?.data?.message || "Product not found."
        );
      } finally {
        setLoading(false);
      }
    };

    fetchProduct();
  }, [id]);

  // Stock status
  const isOutOfStock = Number(product?.stock ?? 0) <= 0;

  const isLowStock =
    Number(product?.stock ?? 0) > 0 &&
    Number(product?.stock ?? 0) <= 5;

  // Add product to cart
  const handleAddToCart = async () => {
    if (!user) {
      navigate("/login", {
        state: { from: `/products/${id}` },
      });
      return;
    }

    if (isOutOfStock) {
      setError("This product is currently out of stock.");
      return;
    }

    if (quantity > product.stock) {
      setError("Requested quantity is not available.");
      return;
    }

    try {
      setAdding(true);
      setError("");
      setMessage("");

      await addToCart(product._id, quantity);

      setMessage("Product added to your cart!");
    } catch (err) {
      setError(
        err.response?.data?.message || "Unable to add product."
      );
    } finally {
      setAdding(false);
    }
  };

  // Loading
  if (loading) {
    return <Box sx={{ minHeight: "70vh", display: "grid", placeItems: "center" }}><CircularProgress /></Box>;
  }

  // Product not found
  if (error && !product) {
    return <Container maxWidth="sm" sx={{ py: 8 }}><Alert severity="error">{error}</Alert></Container>;
  }

  if (!product) return null;

  return (
    <Container maxWidth="xl" sx={{ py: { xs: 4, md: 7 }, minHeight: "70vh" }}>
      <Button component={Link} to="/shop" startIcon={<ArrowBack />} sx={{ mb: 3 }}>Back to Shop</Button>
      <Grid container spacing={5} alignItems="center">
        <Grid size={{ xs: 12, md: 6 }}>
          <Paper elevation={0} sx={{ overflow: "hidden", borderRadius: 4, border: "1px solid", borderColor: "divider" }}>
            <Box
              component="img"
              src={product.image}
              alt={product.name}
              onError={(e) => { e.currentTarget.src = "https://placehold.co/600x470?text=Fresh+Seafood"; }}
              sx={{ width: "100%", height: { xs: 320, md: 470 }, objectFit: "cover" }}
            />
          </Paper>
        </Grid>
        <Grid size={{ xs: 12, md: 6 }}>
          <Typography sx={{ color: "#bc7042", fontWeight: 800, letterSpacing: 1.5, fontSize: 11 }}>{product.category?.name || "Seafood"}</Typography>
          <Typography component="h1" sx={{ mt: 1.5, mb: 1.5, fontSize: { xs: 32, md: 44 }, fontWeight: 900 }}>{product.name}</Typography>
          <Typography sx={{ mb: 2, color: "primary.main", fontSize: 28, fontWeight: 900 }}>₹{Number(product.price).toFixed(2)} <Typography component="span" color="text.secondary" sx={{ fontSize: 14 }}>/{product.unit}</Typography></Typography>
          <Typography sx={{ mb: 2.5, color: "text.secondary", lineHeight: 1.8 }}>{product.description}</Typography>
          <Alert severity={isOutOfStock ? "error" : isLowStock ? "warning" : "success"} sx={{ mb: 2 }}>
            {isOutOfStock ? "Out of Stock" : isLowStock ? `Only ${product.stock} ${product.unit} left` : `In Stock - ${product.stock} ${product.unit} available`}
          </Alert>
          {!isOutOfStock && (
            <Box sx={{ display: "flex", alignItems: "center", gap: 1, mb: 2 }}>
              <IconButton disabled={quantity <= 1} onClick={() => setQuantity((q) => Math.max(1, q - 1))}><Remove /></IconButton>
              <Typography sx={{ minWidth: 40, textAlign: "center", fontWeight: 900 }}>{quantity}</Typography>
              <IconButton disabled={quantity >= product.stock} onClick={() => setQuantity((q) => Math.min(product.stock, q + 1))}><Add /></IconButton>
            </Box>
          )}
          {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}
          {message && <Alert severity="success" sx={{ mb: 2 }}>{message}</Alert>}
          <Button variant="contained" size="large" onClick={handleAddToCart} disabled={isOutOfStock || adding} sx={{ mr: 1 }}>
            {isOutOfStock ? "Out of Stock" : adding ? "Adding..." : "Add to Cart"}
          </Button>
          <Button component={Link} to="/cart" size="large">View Cart</Button>
        </Grid>
      </Grid>
    </Container>
  );
}

export default ProductDetails;
