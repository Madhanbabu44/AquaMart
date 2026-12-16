
import { Link, useNavigate } from "react-router-dom";

import { useWishlist } from "../context/WishlistContext";
import { useAuth } from "../context/AuthContext";
import { FiHeart } from "react-icons/fi";
import { Box, Button, Card, CardContent, CardMedia, Chip, IconButton, Typography } from "@mui/material";

function ProductCard({ product }) {
  const navigate = useNavigate();

  const { user } = useAuth();

  const {
    isInWishlist,
    toggleWishlist,
  } = useWishlist();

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
      alert(
        error.response?.data?.message ||
        "Unable to update wishlist."
      );
    }
  };

  return (
    <Card elevation={0} sx={{ height: "100%", display: "flex", flexDirection: "column", border: "1px solid", borderColor: "divider", transition: ".25s", "&:hover": { transform: "translateY(-6px)", boxShadow: 4 } }}>
      <Box sx={{ position: "relative" }}>
        <Link to={`/products/${product._id}`}>
          <CardMedia
            component="img"
            src={product.image}
            alt={product.name}
            sx={{ height: { xs: 150, md: 220 }, objectFit: "cover" }}
            onError={(e) => { e.currentTarget.src = "https://placehold.co/400x300?text=Fresh+Seafood"; }}
          />
        </Link>
        <IconButton onClick={handleWishlist} sx={{ position: "absolute", top: 12, right: 12, bgcolor: "white", boxShadow: 2, color: isFavourite ? "error.main" : "text.secondary" }}>
          <FiHeart fill={isFavourite ? "currentColor" : "none"} />
        </IconButton>
        {isOutOfStock && <Chip label="Out of Stock" color="error" size="small" sx={{ position: "absolute", top: 12, left: 12, fontWeight: 800 }} />}
      </Box>
      <CardContent sx={{ flex: 1, display: "flex", flexDirection: "column" }}>
        <Typography variant="caption" sx={{ color: "#bc7042", fontWeight: 800, textTransform: "uppercase" }}>{product.category?.name || "Seafood"}</Typography>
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
    </Card>
  );
}

export default ProductCard;
