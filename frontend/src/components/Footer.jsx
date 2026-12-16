import { Link } from "react-router-dom";
import { Box, Container, Grid, Typography } from "@mui/material";

function Footer() {
  return (
    <Box
      component="footer"
      sx={{
        position: "relative",
        zIndex: 5,
        background: "linear-gradient(180deg, #071426 0%, #0b192c 100%)",
        color: "#eaf6fb",
        mt: "auto",
        borderTop: "3px solid",
        borderImage: "linear-gradient(90deg, #38bdf8, #0284c7, #fb923c) 1",
      }}
    >
      <Container maxWidth="xl" sx={{ py: 7 }}>
        <Grid container spacing={6}>
          <Grid size={{ xs: 12, md: 5 }}>
            <Typography component={Link} to="/" sx={{ color: "#ffffff", fontFamily: '"Outfit", sans-serif', fontSize: 26, fontWeight: 900, textDecoration: "none", letterSpacing: "-0.02em" }}>
              Aqua<span style={{ color: "#38bdf8" }}>Mart</span>
            </Typography>
            <Typography sx={{ mt: 2, maxWidth: 360, color: "#c5dbe8", lineHeight: 1.8, fontSize: 14 }}>
              Bringing fresh, quality seafood straight from the ocean to your doorstep.
            </Typography>
          </Grid>
          <Grid size={{ xs: 6, md: 3 }}>
            <Typography sx={{ mb: 2, fontWeight: 800, color: "#ffffff" }}>Quick Links</Typography>
            <Box sx={{ display: "grid", gap: 1.25 }}>
              <Typography component={Link} to="/" sx={{ color: "#c5dbe8", fontSize: 14, textDecoration: "none", "&:hover": { color: "#38bdf8" } }}>Home</Typography>
              <Typography component={Link} to="/shop" sx={{ color: "#c5dbe8", fontSize: 14, textDecoration: "none", "&:hover": { color: "#38bdf8" } }}>Shop</Typography>
              <Typography component="a" href="/#categories" sx={{ color: "#c5dbe8", fontSize: 14, textDecoration: "none", "&:hover": { color: "#38bdf8" } }}>Categories</Typography>
            </Box>
          </Grid>
          <Grid size={{ xs: 6, md: 4 }}>
            <Typography sx={{ mb: 2, fontWeight: 800, color: "#ffffff" }}>Customer Support</Typography>
            <Typography sx={{ color: "#c5dbe8", fontSize: 14 }}>support@aquamart.com</Typography>
            <Typography sx={{ mt: 1, color: "#fb923c", fontWeight: 700, fontSize: 14 }}>+91 98765 43210</Typography>
          </Grid>
        </Grid>
      </Container>
      <Box sx={{ textAlign: "center", py: 2.5, borderTop: "1px solid rgba(56, 189, 248, 0.14)", color: "#94a3b8", fontSize: 12 }}>
        © {new Date().getFullYear()} AquaMart. All rights reserved.
      </Box>
    </Box>
  );
}

export default Footer;