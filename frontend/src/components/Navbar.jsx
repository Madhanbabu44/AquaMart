
import { useState } from "react";
import {
  Link,
  NavLink,
  useLocation,
  useNavigate,
} from "react-router-dom";

import { useAuth } from "../context/AuthContext";
import { useCart } from "../context/CartContext";
import { useWishlist } from "../context/WishlistContext";
import NotificationBell from "./NotificationBell";

import {
  AppBar,
  Badge,
  Box,
  Button,
  Container,
  Divider,
  Drawer,
  IconButton,
  List,
  ListItemButton,
  ListItemText,
  Toolbar,
  Typography,
  useMediaQuery,
} from "@mui/material";

import {
  Close as CloseIcon,
  FavoriteBorder,
  Menu as MenuIcon,
  ShoppingCartOutlined,
  ReceiptLongOutlined,
} from "@mui/icons-material";

import { useTheme } from "@mui/material/styles";

function Navbar() {
  const { user, logout, loading } = useAuth();
  const { cartCount } = useCart();
  const { wishlist } = useWishlist();

  const navigate = useNavigate();
  const location = useLocation();
  const theme = useTheme();
  const mobile = useMediaQuery(theme.breakpoints.down("md"));
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const isLanding = location.pathname === "/";

  const handleLogout = async () => {
    try {
      await logout();
      setMobileMenuOpen(false);
      navigate("/", { replace: true });
    } catch (error) {
      console.error("Logout failed:", error);
    }
  };

  return (
    <AppBar
      position={isLanding ? "fixed" : "sticky"}
      elevation={0}
      sx={{
        bgcolor: isLanding ? "rgba(7, 20, 38, 0.58)" : "rgba(11, 25, 44, 0.94)",
        color: "#eaf6fb",
        borderBottom: "1px solid rgba(56, 189, 248, 0.18)",
        backdropFilter: "blur(16px)",
      }}
    >
      <Container maxWidth="xl">
        <Toolbar
          disableGutters
          sx={{
            minHeight: { xs: 64, md: 74 },
            gap: 2,
          }}
        >
          {/* Logo */}
          <Typography
            component={Link}
            to="/"
            sx={{
              mr: mobile ? "auto" : 4,
              color: "#ffffff",
              fontFamily: '"Outfit", sans-serif',
              fontWeight: 900,
              fontSize: 25,
              letterSpacing: "-0.03em",
              textDecoration: "none",
              whiteSpace: "nowrap",
              display: "flex",
              alignItems: "center",
              gap: 1,
            }}
          >
            Aqua<span style={{ color: "#38bdf8" }}>Mart</span>
          </Typography>

          {/* Navigation Links */}
          {!mobile && (
            <Box
              sx={{
                display: "flex",
                alignItems: "center",
                gap: 1.5,
                flex: 1,
                "& .MuiButton-root": {
                  color: "#d6e8f2",
                  fontWeight: 600,
                  borderRadius: 99,
                  px: 1.75,
                  "&:hover": { color: "#ffffff", bgcolor: "rgba(56, 189, 248, 0.14)" },
                  "&.active": { color: "#38bdf8", bgcolor: "rgba(56, 189, 248, 0.16)", fontWeight: 700 },
                },
              }}
            >
              <Button
                component={NavLink}
                to="/"
                color="inherit"
                sx={{ textTransform: "none" }}
              >
                Home
              </Button>

              <Button
                component={NavLink}
                to="/shop"
                color="inherit"
                sx={{ textTransform: "none" }}
              >
                Shop
              </Button>

              <Button
                component={Link}
                to="/#categories"
                color="inherit"
                sx={{ textTransform: "none" }}
              >
                Categories
              </Button>

              <Button
                component={Link}
                to="/#about"
                color="inherit"
                sx={{ textTransform: "none" }}
              >
                About
              </Button>

              {/* Admin Navigation */}
              {!loading && user?.role === "admin" && (
                <>
                  <Button
                    component={NavLink}
                    to="/admin"
                    color="inherit"
                    sx={{ textTransform: "none" }}
                  >
                    Admin Panel
                  </Button>

                  <Button
                    component={NavLink}
                    to="/admin/billing"
                    color="inherit"
                    startIcon={<ReceiptLongOutlined />}
                    sx={{ textTransform: "none" }}
                  >
                    Billing
                  </Button>
                </>
              )}

              {/* Customer Navigation */}
              {!loading && user?.role === "customer" && (
                <>
                  <Button
                    component={NavLink}
                    to="/my-orders"
                    color="inherit"
                    sx={{ textTransform: "none" }}
                  >
                    My Orders
                  </Button>

                  <Button
                    component={NavLink}
                    to="/addresses"
                    color="inherit"
                    sx={{ textTransform: "none" }}
                  >
                    Addresses
                  </Button>

                  <Button
                    component={NavLink}
                    to="/profile"
                    color="inherit"
                    sx={{ textTransform: "none" }}
                  >
                    Profile
                  </Button>
                </>
              )}
            </Box>
          )}

          {/* Right Side Actions */}
          <Box
            sx={{
              display: "flex",
              alignItems: "center",
              gap: 1,
            }}
          >
            {/* Cart */}
            {user?.role !== "admin" && (
              <Button
                component={Link}
                to="/cart"
                variant="contained"
                size="small"
                startIcon={
                  <Badge badgeContent={cartCount} color="secondary">
                    <ShoppingCartOutlined />
                  </Badge>
                }
                sx={{
                  textTransform: "none",
                  borderRadius: 99,
                  display: {
                    xs: "none",
                    sm: "inline-flex",
                  },
                }}
              >
                Cart
              </Button>
            )}

            {/* Notifications */}
            {user && <NotificationBell />}

            {/* Wishlist */}
            {!loading && user?.role === "customer" && (
              <Button
                component={Link}
                to="/wishlist"
                color="inherit"
                startIcon={<FavoriteBorder />}
                sx={{
                  textTransform: "none",
                  display: {
                    xs: "none",
                    md: "inline-flex",
                  },
                }}
              >
                {wishlist.length}
              </Button>
            )}

            {/* Login / Register */}
            {!loading && !user && (
              <>
                <Button
                  component={Link}
                  to="/login"
                  color="inherit"
                  sx={{
                    textTransform: "none",
                    color: "#eaf6fb",
                    borderRadius: 99,
                    border: "1px solid rgba(255,255,255,0.28)",
                    px: 2,
                    "&:hover": { bgcolor: "rgba(255,255,255,0.12)" },
                  }}
                >
                  Login
                </Button>

                <Button
                  component={Link}
                  to="/register"
                  variant="contained"
                  color="secondary"
                  sx={{
                    textTransform: "none",
                    borderRadius: 99,
                    color: "#1e0d00",
                    fontWeight: 800,
                  }}
                >
                  Register
                </Button>
              </>
            )}

            {/* User Account */}
            {user && (
              <>
                <Button
                  component={Link}
                  to="/account"
                  color="inherit"
                  sx={{
                    textTransform: "none",
                    display: {
                      xs: "none",
                      sm: "inline-flex",
                    },
                  }}
                >
                  Hi, {user.name?.split(" ")[0]}
                </Button>

                <Button
                  size="small"
                  onClick={handleLogout}
                  sx={{
                    textTransform: "none",
                    display: {
                      xs: "none",
                      md: "inline-flex",
                    },
                  }}
                >
                  Logout
                </Button>
              </>
            )}

            {mobile && (
              <IconButton
                color="inherit"
                aria-label="Open menu"
                onClick={() => setMobileMenuOpen(true)}
              >
                <MenuIcon />
              </IconButton>
            )}
          </Box>
        </Toolbar>
      </Container>

      <Drawer
        anchor="right"
        open={mobileMenuOpen}
        onClose={() => setMobileMenuOpen(false)}
        PaperProps={{
          sx: {
            bgcolor: "#0b192c",
            color: "#eaf6fb",
            borderLeft: "1px solid rgba(56, 189, 248, 0.2)",
          },
        }}
      >
        <Box sx={{ width: 270, p: 2 }} role="presentation">
          <Box sx={{ display: "flex", alignItems: "center", justifyContent: "space-between", mb: 1 }}>
            <Typography sx={{ fontFamily: '"Outfit", sans-serif', fontWeight: 900, fontSize: 22, color: "#ffffff" }}>
              Aqua<span style={{ color: "#38bdf8" }}>Mart</span>
            </Typography>
            <IconButton onClick={() => setMobileMenuOpen(false)} aria-label="Close menu" sx={{ color: "#eaf6fb" }}>
              <CloseIcon />
            </IconButton>
          </Box>
          <Divider sx={{ mb: 1, borderColor: "rgba(255,255,255,0.12)" }} />
          <List dense>
            <ListItemButton component={Link} to="/" onClick={() => setMobileMenuOpen(false)}>
              <ListItemText primary="Home" />
            </ListItemButton>
            <ListItemButton component={Link} to="/shop" onClick={() => setMobileMenuOpen(false)}>
              <ListItemText primary="Shop" />
            </ListItemButton>
            <ListItemButton component={Link} to="/#categories" onClick={() => setMobileMenuOpen(false)}>
              <ListItemText primary="Categories" />
            </ListItemButton>
            <ListItemButton component={Link} to="/#about" onClick={() => setMobileMenuOpen(false)}>
              <ListItemText primary="About" />
            </ListItemButton>
            {user?.role !== "admin" && (
              <ListItemButton component={Link} to="/cart" onClick={() => setMobileMenuOpen(false)}>
                <ListItemText primary={`Cart (${cartCount})`} />
              </ListItemButton>
            )}
            {!loading && user?.role === "customer" && (
              <>
                <Divider sx={{ my: 1 }} />
                <ListItemButton component={Link} to="/wishlist" onClick={() => setMobileMenuOpen(false)}>
                  <ListItemText primary={`Wishlist (${wishlist.length})`} />
                </ListItemButton>
                <ListItemButton component={Link} to="/my-orders" onClick={() => setMobileMenuOpen(false)}>
                  <ListItemText primary="My Orders" />
                </ListItemButton>
                <ListItemButton component={Link} to="/addresses" onClick={() => setMobileMenuOpen(false)}>
                  <ListItemText primary="Addresses" />
                </ListItemButton>
                <ListItemButton component={Link} to="/profile" onClick={() => setMobileMenuOpen(false)}>
                  <ListItemText primary="Profile" />
                </ListItemButton>
              </>
            )}
            {!loading && user?.role === "admin" && (
              <>
                <Divider sx={{ my: 1 }} />
                <ListItemButton component={Link} to="/admin" onClick={() => setMobileMenuOpen(false)}>
                  <ListItemText primary="Admin Panel" />
                </ListItemButton>
                <ListItemButton component={Link} to="/admin/billing" onClick={() => setMobileMenuOpen(false)}>
                  <ListItemText primary="Billing" />
                </ListItemButton>
              </>
            )}
            {user ? (
              <>
                <Divider sx={{ my: 1 }} />
                <ListItemButton component={Link} to="/account" onClick={() => setMobileMenuOpen(false)}>
                  <ListItemText primary={`Account (${user.name?.split(" ")[0]})`} />
                </ListItemButton>
                <ListItemButton onClick={handleLogout}>
                  <ListItemText primary="Logout" />
                </ListItemButton>
              </>
            ) : !loading && (
              <>
                <Divider sx={{ my: 1 }} />
                <ListItemButton component={Link} to="/login" onClick={() => setMobileMenuOpen(false)}>
                  <ListItemText primary="Login" />
                </ListItemButton>
                <ListItemButton component={Link} to="/register" onClick={() => setMobileMenuOpen(false)}>
                  <ListItemText primary="Register" />
                </ListItemButton>
              </>
            )}
          </List>
        </Box>
      </Drawer>
    </AppBar>
  );
}

export default Navbar;
