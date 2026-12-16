import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api from "../services/api";
import ProductCard from "../components/ProductCard";
import { FiCheck } from "react-icons/fi";
import { Box, Button, Container, Grid, Typography } from "@mui/material";

function Home() {
  const [categories, setCategories] = useState([]);
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const fetchHomeData = async () => {
      try {
        const [categoryResponse, productResponse] = await Promise.all([
          api.get("/categories"),
          api.get("/products?limit=8&sort=newest"),
        ]);

        setCategories(categoryResponse.data.data || []);
        setProducts(productResponse.data.data.products || []);
      } catch (err) {
        setError(
          err.response?.data?.message ||
          "Unable to load products. Please check the backend."
        );
      } finally {
        setLoading(false);
      }
    };

    fetchHomeData();
  }, []);

  return (
    <>
      <Box component="section" sx={{ bgcolor: "#edf7f3", py: { xs: 7, md: 10 } }}>
        <Container maxWidth="xl">
          <Grid container spacing={6} alignItems="center">
            <Grid size={{ xs: 12, md: 6 }}>
              <Typography sx={{ color: "#bc7042", fontWeight: 800, letterSpacing: 2, fontSize: 11 }}>FRESHNESS YOU CAN TRUST</Typography>
              <Typography component="h1" sx={{ mt: 2.5, mb: 2, color: "primary.dark", fontWeight: 900, fontSize: { xs: 42, md: 68 }, lineHeight: 1.02, letterSpacing: -2.5 }}>
                Fresh Seafood.<br /><Box component="span" sx={{ color: "primary.main" }}>Delivered Fresh.</Box>
              </Typography>
              <Typography sx={{ maxWidth: 520, color: "text.secondary", fontSize: 16, lineHeight: 1.8 }}>
              Discover premium quality fish and seafood, carefully
              selected and delivered fresh to your doorstep.
              </Typography>
              <Box sx={{ display: "flex", gap: 1.5, mt: 3, flexWrap: "wrap" }}>
                <Button component={Link} to="/shop" variant="contained" size="large" sx={{ borderRadius: 99 }}>Explore Products</Button>
                <Button component="a" href="#categories" variant="outlined" size="large" sx={{ borderRadius: 99 }}>View Categories</Button>
              </Box>
              <Box sx={{ display: "flex", gap: 2.5, mt: 3, flexWrap: "wrap" }}>
                {["Fresh Quality", "Easy Ordering", "Secure Shopping"].map((item) => (
                  <Typography key={item} sx={{ display: "flex", alignItems: "center", gap: 0.75, color: "text.secondary", fontSize: 13, fontWeight: 700 }}>
                    <FiCheck /> {item}
                  </Typography>
                ))}
              </Box>
            </Grid>
            <Grid size={{ xs: 12, md: 6 }}>
              <Box component="img"
              src="https://images.unsplash.com/photo-1510130387422-82bed34b37e9?w=1000"
              alt="Fresh seafood"
              sx={{ width: "100%", height: { xs: 300, md: 460 }, borderRadius: "36px 36px 36px 10px", boxShadow: 8, objectFit: "cover" }}
              />
            </Grid>
          </Grid>
        </Container>
      </Box>

      <Container maxWidth="xl" component="section" id="categories" sx={{ py: { xs: 7, md: 10 } }}>
        <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "end", mb: 4 }}>
          <Box>
            <Typography sx={{ color: "#bc7042", fontWeight: 800, letterSpacing: 2, fontSize: 10 }}>EXPLORE OUR COLLECTION</Typography>
            <Typography component="h2" sx={{ mt: 1, fontSize: { xs: 28, md: 38 }, fontWeight: 900 }}>Shop by Categories</Typography>
            <Typography sx={{ mt: 1, color: "text.secondary" }}>Find your favourite seafood collection.</Typography>
          </Box>
          <Button component={Link} to="/shop" sx={{ textDecoration: "underline" }}>View All</Button>
        </Box>
        <Grid container spacing={2}>
          {categories.length > 0 ? (
            categories.map((category) => (
              <Grid size={{ xs: 6, md: 3 }} key={category._id}>
                <Box component={Link} to={`/shop?category=${category._id}`} sx={{ position: "relative", height: 250, display: "block", overflow: "hidden", borderRadius: 3, textDecoration: "none" }}>
                  <Box component="img" src={category.image || "https://placehold.co/500x400?text=Seafood"} alt={category.name} sx={{ width: "100%", height: "100%", objectFit: "cover" }} />
                  <Box sx={{ position: "absolute", inset: 0, display: "flex", flexDirection: "column", justifyContent: "end", p: 3, color: "white", background: "linear-gradient(transparent 25%, rgba(5,46,49,.88))" }}>
                    <Typography variant="h6" fontWeight={800}>{category.name}</Typography>
                  </Box>
                </Box>
              </Grid>
            ))
          ) : (
            <Typography>No categories available yet.</Typography>
          )}
        </Grid>
      </Container>

      <Box component="section" sx={{ bgcolor: "#f7fbf9", py: { xs: 7, md: 10 } }}>
        <Container maxWidth="xl">
          <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "end", mb: 4 }}>
            <Box>
              <Typography sx={{ color: "#bc7042", fontWeight: 800, letterSpacing: 2, fontSize: 10 }}>HANDPICKED FOR YOU</Typography>
              <Typography component="h2" sx={{ mt: 1, fontSize: { xs: 28, md: 38 }, fontWeight: 900 }}>Featured Products</Typography>
              <Typography sx={{ mt: 1, color: "text.secondary" }}>Discover our latest seafood products.</Typography>
            </Box>
            <Button component={Link} to="/shop">Shop All</Button>
          </Box>

          {loading ? (
            <Typography align="center" sx={{ py: 6 }}>Loading products...</Typography>
          ) : error ? (
            <Typography align="center" color="error" sx={{ py: 6 }}>{error}</Typography>
          ) : products.length > 0 ? (
            <Grid container spacing={2}>
              {products.slice(0, 8).map((product) => (
                <Grid size={{ xs: 6, sm: 4, md: 3 }} key={product._id}>
                  <ProductCard product={product} />
                </Grid>
              ))}
            </Grid>
          ) : (
            <Typography align="center" sx={{ py: 6 }}>No products available yet.</Typography>
          )}
        </Container>
      </Box>

      <Box component="section" id="about" sx={{ bgcolor: "#082f35", color: "white", py: { xs: 7, md: 10 } }}>
        <Container maxWidth="xl">
          <Grid container spacing={6} alignItems="center">
            <Grid size={{ xs: 12, md: 6 }}>
            <Typography sx={{ color: "#f5b27f", fontWeight: 800, letterSpacing: 2, fontSize: 10 }}>WHY AQUAMART?</Typography>
            <Typography component="h2" sx={{ mt: 1.5, mb: 2, fontSize: { xs: 28, md: 38 }, fontWeight: 900 }}>Freshness is our promise.</Typography>
            <Typography sx={{ mb: 3, maxWidth: 520, color: "#bed0cb", lineHeight: 1.8 }}>
              We make seafood shopping simple. Explore our collection,
              choose your favourites and enjoy a convenient online
              shopping experience.
            </Typography>
            <Button component={Link} to="/shop" variant="contained" size="large">Start Shopping</Button>
            </Grid>
            <Grid size={{ xs: 12, md: 6 }}>
              <Grid container spacing={2}>
                {["Quality Selection", "Convenient Shopping", "Customer Focused"].map((item, index) => (
                  <Grid size={12} key={item}>
                    <Box sx={{ display: "flex", alignItems: "center", gap: 2, p: 2.5, borderRadius: 3, bgcolor: "rgba(255,255,255,.06)", border: "1px solid rgba(255,255,255,.09)" }}>
                      <Typography sx={{ color: "#f5b27f", fontWeight: 900 }}>0{index + 1}</Typography>
                      <Typography fontWeight={800}>{item}</Typography>
                    </Box>
                  </Grid>
                ))}
              </Grid>
            </Grid>
          </Grid>
        </Container>
      </Box>
    </>
  );
}

export default Home;