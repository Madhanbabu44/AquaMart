
import { useState } from "react";
import { Link } from "react-router-dom";
import { useWishlist } from "../context/WishlistContext";
import { FiHeart } from "react-icons/fi";
import { Alert, Box, Button, Card, CardContent, CardMedia, Container, Grid, Typography } from "@mui/material";

function Wishlist() {
  const {
    wishlist,
    loading,
    removeFromWishlist,
    clearWishlist,
  } = useWishlist();

  const [error, setError] = useState("");

  const handleRemove = async (productId) => {
    setError("");
    try {
      await removeFromWishlist(productId);
    } catch (err) {
      setError(
        err.response?.data?.message ||
        "Unable to remove product."
      );
    }
  };

  const handleClear = async () => {
    if (!window.confirm("Clear your entire wishlist?")) {
      return;
    }

    setError("");
    try {
      await clearWishlist();
    } catch (err) {
      setError(
        err.response?.data?.message ||
        "Unable to clear wishlist."
      );
    }
  };

  if (loading) return <Typography align="center" sx={{ py: 10 }}>Loading wishlist...</Typography>;

  return (
    <Container maxWidth="xl" sx={{ py: { xs: 5, md: 8 }, minHeight: "70vh" }}>
      <Box sx={{ mb: 4 }}>
        <Typography sx={{ color: "primary.main", fontWeight: 800, letterSpacing: 1.8, fontSize: 10 }}>YOUR FAVOURITES</Typography>
        <Typography component="h1" sx={{ mt: 1, fontSize: { xs: 29, md: 38 }, fontWeight: 900 }}>My Wishlist</Typography>
      </Box>
      {error && <Alert severity="error" sx={{ mb: 3 }}>{error}</Alert>}
      {wishlist.length > 0 ? (
        <>
          <Box sx={{ display: "flex", justifyContent: "space-between", mb: 2 }}>
            <Typography color="text.secondary">{wishlist.length} saved product(s)</Typography>
            <Button variant="outlined" color="error" onClick={handleClear}>Clear Wishlist</Button>
          </Box>
          <Grid container spacing={2}>
            {wishlist.map((product) => (
              <Grid size={{ xs: 6, sm: 4, md: 3 }} key={product._id}>
                <Card elevation={0} sx={{ height: "100%", border: "1px solid", borderColor: "divider", borderRadius: 3 }}>
                  <CardMedia component="img" height="210" image={product.image} alt={product.name} />
                  <CardContent>
                    <Typography variant="caption" color="primary.main" fontWeight={800}>{product.category?.name || "Seafood"}</Typography>
                    <Typography variant="h6" sx={{ mt: 1, fontWeight: 900 }}>{product.name}</Typography>
                    <Typography sx={{ mt: 1, fontWeight: 900 }}>₹{Number(product.price).toFixed(2)} <Typography component="span" color="text.secondary" sx={{ fontSize: 12 }}>/{product.unit}</Typography></Typography>
                    <Box sx={{ display: "flex", gap: 1, mt: 2 }}>
                      <Button component={Link} to={`/products/${product._id}`} variant="contained" size="small" fullWidth>View</Button>
                      <Button variant="outlined" color="error" size="small" fullWidth onClick={() => handleRemove(product._id)}>Remove</Button>
                    </Box>
                  </CardContent>
                </Card>
              </Grid>
            ))}
          </Grid>
        </>
      ) : (
        <Box sx={{ py: 8, textAlign: "center" }}>
          <FiHeart size={36} />
          <Typography variant="h5" fontWeight={900} sx={{ mt: 2 }}>Your Wishlist is Empty</Typography>
          <Typography sx={{ mt: 1, mb: 3, color: "text.secondary" }}>Save your favourite seafood products here.</Typography>
          <Button component={Link} to="/shop" variant="contained">Explore Products</Button>
        </Box>
      )}
    </Container>
  );
}

export default Wishlist;
