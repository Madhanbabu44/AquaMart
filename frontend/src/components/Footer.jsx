import { Link } from "react-router-dom";
import { Box, Container, Grid, Typography } from "@mui/material";

function Footer() {
  return (
    <Box component="footer" sx={{ bgcolor: "#08272b", color: "white", mt: "auto" }}>
      <Container maxWidth="xl" sx={{ py: 7 }}>
        <Grid container spacing={6}>
          <Grid size={{ xs: 12, md: 5 }}>
            <Typography component={Link} to="/" sx={{ color: "white", fontSize: 24, fontWeight: 900, textDecoration: "none" }}>
              AquaMart
            </Typography>
            <Typography sx={{ mt: 2, maxWidth: 360, color: "#b4c9bf", lineHeight: 1.8, fontSize: 14 }}>
              Bringing fresh, quality seafood straight from the ocean to your doorstep.
            </Typography>
          </Grid>
          <Grid size={{ xs: 6, md: 3 }}>
            <Typography sx={{ mb: 2, fontWeight: 800 }}>Quick Links</Typography>
            <Box sx={{ display: "grid", gap: 1 }}>
              <Typography component={Link} to="/" sx={{ color: "#b4c9bf", fontSize: 14, textDecoration: "none" }}>Home</Typography>
              <Typography component={Link} to="/shop" sx={{ color: "#b4c9bf", fontSize: 14, textDecoration: "none" }}>Shop</Typography>
              <Typography component="a" href="/#categories" sx={{ color: "#b4c9bf", fontSize: 14, textDecoration: "none" }}>Categories</Typography>
            </Box>
          </Grid>
          <Grid size={{ xs: 6, md: 4 }}>
            <Typography sx={{ mb: 2, fontWeight: 800 }}>Customer Support</Typography>
            <Typography sx={{ color: "#b4c9bf", fontSize: 14 }}>support@aquamart.com</Typography>
            <Typography sx={{ mt: 1, color: "#b4c9bf", fontSize: 14 }}>+91 98765 43210</Typography>
          </Grid>
        </Grid>
      </Container>
      <Box sx={{ textAlign: "center", py: 2.5, borderTop: "1px solid rgba(255,255,255,.08)", color: "#91aaa3", fontSize: 12 }}>
        © {new Date().getFullYear()} AquaMart. All rights reserved.
      </Box>
    </Box>
  );
}

export default Footer;