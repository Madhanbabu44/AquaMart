
import {
  Link,
  NavLink,
  useNavigate,
} from "react-router-dom";

import { useAuth } from "../context/AuthContext";
import { useCart } from "../context/CartContext";
import { useWishlist } from "../context/WishlistContext";
import NotificationBell from "./NotificationBell";
import { AppBar, Badge, Box, Button, Container, Toolbar, Typography, useMediaQuery } from "@mui/material";
import { FavoriteBorder, ShoppingCartOutlined } from "@mui/icons-material";
import { useTheme } from "@mui/material/styles";
function Navbar() {
  const { user, logout, loading } = useAuth();
  const { cartCount } = useCart();
  const { wishlist } = useWishlist();

  const navigate = useNavigate();
  const theme = useTheme();
  const mobile = useMediaQuery(theme.breakpoints.down("md"));

  const handleLogout = async () => {
    try {
      await logout();
      navigate("/", { replace: true });
    } catch (error) {
      console.error("Logout failed:", error);
    }
  };

  return (
    <AppBar
      position="sticky"
      elevation={0}
      sx={{ bgcolor: "rgba(255,255,255,.96)", color: "text.primary", borderBottom: "1px solid", borderColor: "divider", backdropFilter: "blur(16px)" }}
    >
      <Container maxWidth="xl">
        <Toolbar disableGutters sx={{ minHeight: { xs: 68, md: 78 }, gap: 2 }}>
          <Typography component={Link} to="/" sx={{ mr: mobile ? "auto" : 4, color: "#082f35", fontWeight: 900, fontSize: 24, textDecoration: "none", whiteSpace: "nowrap" }}>
            Aqua<span style={{ color: "#f49a64" }}>Mart</span>
          </Typography>

          {!mobile && (
            <Box sx={{ display: "flex", alignItems: "center", gap: 2.5, flex: 1 }}>
              <Button component={NavLink} to="/" color="inherit" sx={{ textTransform: "none" }}>Home</Button>
              <Button component={NavLink} to="/shop" color="inherit" sx={{ textTransform: "none" }}>Shop</Button>
              <Button component={Link} to="/#categories" color="inherit" sx={{ textTransform: "none" }}>Categories</Button>
              <Button component={Link} to="/#about" color="inherit" sx={{ textTransform: "none" }}>About</Button>
              {!loading && user?.role === "admin" && <Button component={NavLink} to="/admin" color="inherit">Admin Panel</Button>}
              {!loading && user?.role === "customer" && (
                <>
                  <Button component={NavLink} to="/my-orders" color="inherit" sx={{ textTransform: "none" }}>My Orders</Button>
                  <Button component={NavLink} to="/addresses" color="inherit" sx={{ textTransform: "none" }}>Addresses</Button>
                  <Button component={NavLink} to="/profile" color="inherit" sx={{ textTransform: "none" }}>Profile</Button>
                </>
              )}
            </Box>
          )}

          <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
            {user?.role !== "admin" && (
              <Button component={Link} to="/cart" variant="contained" size="small" startIcon={<Badge badgeContent={cartCount} color="secondary"><ShoppingCartOutlined /></Badge>} sx={{ textTransform: "none", borderRadius: 99, display: { xs: "none", sm: "inline-flex" } }}>
                Cart
              </Button>
            )}
            {user && <NotificationBell />}
            {!loading && user?.role === "customer" && (
              <Button component={Link} to="/wishlist" color="inherit" startIcon={<FavoriteBorder />} sx={{ textTransform: "none", display: { xs: "none", md: "inline-flex" } }}>
                {wishlist.length}
              </Button>
            )}
            {!loading && !user && (
              <>
                <Button component={Link} to="/login" color="inherit" sx={{ textTransform: "none" }}>Login</Button>
                <Button component={Link} to="/register" variant="contained" sx={{ textTransform: "none", borderRadius: 99 }}>Register</Button>
              </>
            )}
            {user && (
              <>
                <Button component={Link} to="/account" color="inherit" sx={{ textTransform: "none", display: { xs: "none", sm: "inline-flex" } }}>
                  Hi, {user.name?.split(" ")[0]}
                </Button>
                <Button size="small" onClick={handleLogout} sx={{ textTransform: "none", display: { xs: "none", md: "inline-flex" } }}>Logout</Button>
              </>
            )}
          </Box>
        </Toolbar>
      </Container>
    </AppBar>
  );
}

export default Navbar;
