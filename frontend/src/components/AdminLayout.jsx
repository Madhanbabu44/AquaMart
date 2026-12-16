import { useState } from "react";
import { Link, NavLink, Outlet, useLocation, useNavigate } from "react-router-dom";
import {
  AppBar,
  Avatar,
  Box,
  Button,
  Drawer,
  IconButton,
  List,
  ListItemButton,
  ListItemIcon,
  ListItemText,
  Toolbar,
  Typography,
  useMediaQuery,
  useTheme,
} from "@mui/material";
import {
  Menu as MenuIcon,
  Close as CloseIcon,
  Home as HomeIcon,
  Logout as LogoutIcon,
} from "@mui/icons-material";
import {
  FiActivity,
  FiArchive,
  FiBarChart2,
  FiFileText,
  FiFolder,
  FiPackage,
  FiShoppingBag,
} from "react-icons/fi";
import { useAuth } from "../context/AuthContext";
import NotificationBell from "./NotificationBell";

const drawerWidth = 252;

const NAV_SECTIONS = [
  {
    title: "Overview",
    items: [
      { to: "/admin", label: "Dashboard", icon: FiActivity, end: true },
      { to: "/admin/reports", label: "Reports & Analytics", icon: FiBarChart2 },
    ],
  },
  {
    title: "Catalog & Stock",
    items: [
      { to: "/admin/products", label: "Products", icon: FiPackage },
      { to: "/admin/categories", label: "Categories", icon: FiFolder },
      { to: "/admin/inventory", label: "Inventory", icon: FiArchive },
    ],
  },
  {
    title: "Operations",
    items: [
      { to: "/admin/orders", label: "Orders", icon: FiShoppingBag },
      { to: "/admin/billing", label: "Billing & GST", icon: FiFileText },
      { to: "/admin/activity-logs", label: "Activity Logs", icon: FiActivity },
    ],
  },
];

const ROUTE_TITLES = [
  { path: "/admin/reports", title: "Reports & Analytics" },
  { path: "/admin/products", title: "Manage Products" },
  { path: "/admin/categories", title: "Manage Categories" },
  { path: "/admin/inventory", title: "Inventory Management" },
  { path: "/admin/orders", title: "Manage Orders" },
  { path: "/admin/billing", title: "Billing & GST Settings" },
  { path: "/admin/activity-logs", title: "Activity Logs" },
  { path: "/admin", title: "Admin Dashboard" },
];

function AdminLayout() {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const { user, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down("md"));

  const currentTitle =
    ROUTE_TITLES.find((item) =>
      item.path === "/admin"
        ? location.pathname === "/admin"
        : location.pathname.startsWith(item.path)
    )?.title || "Admin Panel";

  const handleLogout = async () => {
    try {
      await logout();
      navigate("/", { replace: true });
    } catch (error) {
      console.error("Logout failed:", error);
    }
  };

  const drawer = (
    <Box sx={{ height: "100%", display: "flex", flexDirection: "column", background: "linear-gradient(180deg, #0b192c 0%, #0f2942 100%)" }}>
      <Toolbar sx={{ px: 2.5, minHeight: "78px !important", borderBottom: "1px solid rgba(255,255,255,0.06)" }}>
        <Box component={Link} to="/admin" sx={{ display: "flex", alignItems: "center", gap: 1.25, color: "white", textDecoration: "none" }}>
          <Avatar sx={{ background: "linear-gradient(135deg, #0284c7, #38bdf8)", color: "white", fontWeight: 900 }}>AM</Avatar>
          <Box>
            <Typography sx={{ fontFamily: '"Outfit", sans-serif', fontWeight: 800, lineHeight: 1 }}>AquaMart</Typography>
            <Typography sx={{ color: "#38bdf8", fontSize: 9, fontWeight: 700, letterSpacing: 1.5, mt: 0.6 }}>ADMIN CONSOLE</Typography>
          </Box>
        </Box>
        {isMobile && (
          <IconButton sx={{ ml: "auto", color: "white" }} onClick={() => setSidebarOpen(false)}>
            <CloseIcon />
          </IconButton>
        )}
      </Toolbar>

      <Box sx={{ flex: 1, overflowY: "auto", px: 1.5, py: 2 }}>
        {NAV_SECTIONS.map((section) => (
          <Box key={section.title} sx={{ mb: 2 }}>
            <Typography sx={{ px: 1.25, pb: 0.75, color: "#86a39d", fontSize: 9, fontWeight: 800, letterSpacing: 1.5 }}>
              {section.title.toUpperCase()}
            </Typography>
            <List disablePadding>
              {section.items.map((item) => (
                <ListItemButton
                  key={item.to}
                  component={NavLink}
                  to={item.to}
                  end={item.end}
                  onClick={() => setSidebarOpen(false)}
                  sx={{
                    mb: 0.5,
                    borderRadius: 2.5,
                    color: "#94a3b8",
                    transition: "all 0.2s ease",
                    "&:hover": {
                      bgcolor: "rgba(255,255,255,0.06)",
                      color: "white",
                      transform: "translateX(3px)",
                    },
                    "&.active": {
                      background: "linear-gradient(90deg, rgba(2,132,199,0.28) 0%, rgba(56,189,248,0.12) 100%)",
                      color: "#38bdf8",
                      borderLeft: "3px solid #38bdf8",
                    },
                  }}
                >
                  <ListItemIcon sx={{ minWidth: 36, color: "inherit" }}>
                    <item.icon />
                  </ListItemIcon>
                  <ListItemText primary={item.label} primaryTypographyProps={{ fontSize: 13, fontWeight: 700 }} />
                </ListItemButton>
              ))}
            </List>
          </Box>
        ))}
      </Box>

      <Box sx={{ p: 1.5, borderTop: "1px solid rgba(255,255,255,.08)" }}>
        <ListItemButton component={Link} to="/" sx={{ borderRadius: 2, color: "#bdd0cb" }}>
          <ListItemIcon sx={{ minWidth: 36, color: "inherit" }}><HomeIcon /></ListItemIcon>
          <ListItemText primary="Back to Storefront" primaryTypographyProps={{ fontSize: 13 }} />
        </ListItemButton>
        <ListItemButton onClick={handleLogout} sx={{ borderRadius: 2, color: "#ffc0ad" }}>
          <ListItemIcon sx={{ minWidth: 36, color: "inherit" }}><LogoutIcon /></ListItemIcon>
          <ListItemText primary="Logout" primaryTypographyProps={{ fontSize: 13 }} />
        </ListItemButton>
      </Box>
    </Box>
  );

  return (
    <Box sx={{ minHeight: "100vh", bgcolor: "background.default" }}>
      <Drawer
        variant={isMobile ? "temporary" : "permanent"}
        open={isMobile ? sidebarOpen : true}
        onClose={() => setSidebarOpen(false)}
        ModalProps={{ keepMounted: true }}
        sx={{
          width: isMobile ? 0 : drawerWidth,
          flexShrink: 0,
          "& .MuiDrawer-paper": { width: drawerWidth, border: 0 },
        }}
      >
        {drawer}
      </Drawer>

      <Box sx={{ ml: isMobile ? 0 : `${drawerWidth}px`, minHeight: "100vh" }}>
        <AppBar
          position="sticky"
          elevation={0}
          sx={{
            bgcolor: "rgba(255,255,255,0.85)",
            backdropFilter: "blur(16px)",
            color: "text.primary",
            borderBottom: "1px solid",
            borderColor: "divider",
          }}
        >
          <Toolbar sx={{ minHeight: "78px !important", px: { xs: 2, md: 4 } }}>
            {isMobile && (
              <IconButton edge="start" onClick={() => setSidebarOpen(true)} sx={{ mr: 1.5 }}>
                <MenuIcon />
              </IconButton>
            )}
            <Box>
              <Typography sx={{ color: "primary.main", fontSize: 9, fontWeight: 800, letterSpacing: 1.4 }}>AQUAMART ADMIN</Typography>
              <Typography sx={{ fontSize: 20, fontWeight: 800 }}>{currentTitle}</Typography>
            </Box>

            <Box sx={{ ml: "auto", display: "flex", alignItems: "center", gap: 1.25 }}>
              <Button component={Link} to="/shop" variant="outlined" sx={{ display: { xs: "none", sm: "inline-flex" } }}>
                View Shop
              </Button>
              <NotificationBell />
              <Box component={Link} to="/account" sx={{ display: "flex", alignItems: "center", gap: 1, color: "#173e3c", textDecoration: "none" }}>
                <Avatar sx={{ bgcolor: "primary.main" }}>{user?.name?.charAt(0)?.toUpperCase() || "A"}</Avatar>
                <Box sx={{ display: { xs: "none", sm: "block" } }}>
                  <Typography sx={{ fontSize: 12, fontWeight: 800 }}>{user?.name?.split(" ")[0] || "Admin"}</Typography>
                  <Typography sx={{ fontSize: 9, color: "#84918d" }}>Administrator</Typography>
                </Box>
              </Box>
            </Box>
          </Toolbar>
        </AppBar>
        <Box component="main" sx={{ minHeight: "calc(100vh - 78px)" }}>
          <Outlet />
        </Box>
      </Box>
    </Box>
  );
}

export default AdminLayout;
