
import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";

import { useWishlist } from "../context/WishlistContext";
import { useAuth } from "../context/AuthContext";
import { FiHeart } from "react-icons/fi";
import { Alert, Box, Button, Card, CardContent, CardMedia, Chip, IconButton, Snackbar, Typography } from "@mui/material";

function ProductCard({ product }) {
  const navigate = useNavigate();

  const { user } = useAuth();

  const {
    isInWishlist,
    toggleWishlist,
  } = useWishlist();

  const [wishlistError, setWishlistError] = useState("");

  const stock = Number(product.stock || 0);

  const isOutOfStock = stock <= 0;
  const isLowStock = stock > 0 && stock <= 5;
  const isFavourite = isInWishlist(product._id);

  const handleWishlist = async () => {
    if (!user) {
      navigate("/login", {
        state: { from: "/shop" },
      });
      return;
    }

    try {
      await toggleWishlist(product._id);
    } catch (error) {
      setWishlistError(
        error.response?.data?.message ||
        "Unable to update wishlist."
      );
    }
  };

  return (
    <Card
      elevation={0}
      sx={{
        height: "100%",
        display: "flex",
        flexDirection: "column",
        border: "1px solid",
        borderColor: "divider",
        boxShadow: "0 4px 20px rgba(15, 23, 42, 0.04)",
        "&:hover": {
          transform: "translateY(-8px)",
          boxShadow: "0 20px 35px -10px rgba(2, 132, 199, 0.18)",
          borderColor: "primary.light",
          "& .product-img": { transform: "scale(1.06)" },
        },
      }}
    >
      <Box sx={{ position: "relative", overflow: "hidden" }}>
        <Link to={`/products/${product._id}`}>
          <CardMedia
            className="product-img"
            component="img"
            src={product.image}
            alt={product.name}
            sx={{ height: { xs: 150, md: 220 }, objectFit: "cover", transition: "transform 0.45s cubic-bezier(0.16, 1, 0.3, 1)" }}
            onError={(e) => { e.currentTarget.src = "https://placehold.co/400x300?text=Fresh+Seafood"; }}
          />
        </Link>
        <IconButton
          onClick={handleWishlist}
          sx={{
            position: "absolute",
            top: 12,
            right: 12,
            bgcolor: "rgba(255,255,255,0.92)",
            backdropFilter: "blur(8px)",
            boxShadow: 2,
            color: isFavourite ? "error.main" : "text.secondary",
            transition: "transform 0.2s ease",
            "&:hover": { bgcolor: "white", transform: "scale(1.1)" },
          }}
        >
          <FiHeart fill={isFavourite ? "currentColor" : "none"} />
        </IconButton>
        {isOutOfStock && <Chip label="Out of Stock" color="error" size="small" sx={{ position: "absolute", top: 12, left: 12, fontWeight: 800 }} />}
      </Box>
      <CardContent sx={{ flex: 1, display: "flex", flexDirection: "column" }}>
        <Typography variant="caption" sx={{ color: "secondary.main", fontWeight: 800, textTransform: "uppercase", letterSpacing: 0.8 }}>{product.category?.name || "Seafood"}</Typography>
        <Typography component={Link} to={`/products/${product._id}`} variant="subtitle1" sx={{ mt: 1, mb: 1.25, minHeight: 44, color: "text.primary", fontWeight: 800, textDecoration: "none" }}>{product.name}</Typography>
        <Typography sx={{ color: "primary.dark", fontWeight: 900 }}>
          ₹{Number(product.price).toFixed(2)}
          <Typography component="span" sx={{ color: "text.secondary", fontSize: 12 }}> / {product.unit}</Typography>
        </Typography>
        <Typography variant="caption" sx={{ my: 1.25, color: isOutOfStock ? "error.main" : isLowStock ? "warning.main" : "success.main", fontWeight: 800 }}>
          {isOutOfStock ? "Out of Stock" : isLowStock ? `Only ${stock} left` : "In Stock"}
        </Typography>
        <Button component={Link} to={`/products/${product._id}`} disabled={isOutOfStock} variant="contained" fullWidth sx={{ mt: "auto" }}>
          {isOutOfStock ? "Currently Unavailable" : "View Product"}
        </Button>
      </CardContent>
      <Snackbar
        open={Boolean(wishlistError)}
        autoHideDuration={4000}
        onClose={() => setWishlistError("")}
        anchorOrigin={{ vertical: "bottom", horizontal: "center" }}
      >
        <Alert severity="error" onClose={() => setWishlistError("")} variant="filled">
          {wishlistError}
        </Alert>
      </Snackbar>
    </Card>
  );
}

export default ProductCard;
