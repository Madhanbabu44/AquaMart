import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  Alert,
  Avatar,
  Box,
  Button,
  Chip,
  CircularProgress,
  Container,
  Grid,
  Paper,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Typography,
} from "@mui/material";
import {
  Add as AddIcon,
  Inventory2Outlined,
  CategoryOutlined,
  ShoppingBagOutlined,
  PendingActionsOutlined,
  AttachMoneyOutlined,
  WarningAmberOutlined,
  RefreshOutlined,
  ArrowForward,
} from "@mui/icons-material";
import api from "../services/api";

function AdminDashboard() {
  const [stats, setStats] = useState({});
  const [recentOrders, setRecentOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");
  const [lastUpdated, setLastUpdated] = useState(null);

  const fetchDashboard = useCallback(async (isRefresh = false) => {
    try {
      if (isRefresh) setRefreshing(true);
      else setLoading(true);
      setError("");
      const response = await api.get("/dashboard/admin");
      setStats(response.data.data?.stats || {});
      setRecentOrders(response.data.data?.recentOrders || []);
      setLastUpdated(new Date());
    } catch (err) {
      setError(err.response?.data?.message || "Unable to load dashboard.");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => { fetchDashboard(); }, [fetchDashboard]);

  const formatAmount = (amount) => Number(amount || 0).toLocaleString("en-IN", {
    style: "currency", currency: "INR", maximumFractionDigits: 2,
  });
  const formatDate = (date) => date ? new Date(date).toLocaleDateString("en-IN", {
    day: "2-digit", month: "short", year: "numeric",
  }) : "-";
  const statusColor = (status) => {
    const value = status?.toLowerCase();
    if (value === "delivered" || value === "paid") return "success";
    if (value === "cancelled" || value === "failed") return "error";
    if (value === "shipped" || value === "processing") return "info";
    return "warning";
  };

  const cards = [
    { title: "Total Products", value: stats.totalProducts ?? 0, subtitle: `${stats.activeProducts ?? 0} active`, icon: Inventory2Outlined, link: "/admin/products" },
    { title: "Categories", value: stats.totalCategories ?? 0, subtitle: "Product categories", icon: CategoryOutlined, link: "/admin/categories" },
    { title: "Total Orders", value: stats.totalOrders ?? 0, subtitle: "All customer orders", icon: ShoppingBagOutlined, link: "/admin/orders" },
    { title: "Pending Orders", value: stats.pendingOrders ?? 0, subtitle: "Orders to process", icon: PendingActionsOutlined, link: "/admin/orders" },
    { title: "Paid Revenue", value: formatAmount(stats.totalRevenue), subtitle: "Successfully paid", icon: AttachMoneyOutlined },
    { title: "Low Stock", value: stats.lowStockProducts ?? 0, subtitle: "Stock quantity <= 5", icon: WarningAmberOutlined, link: "/admin/inventory", warning: true },
  ];

  if (loading) {
    return (
      <Box sx={{ minHeight: "70vh", display: "grid", placeItems: "center" }}>
        <CircularProgress />
      </Box>
    );
  }

  return (
    <Container maxWidth="xl" sx={{ py: 4 }}>
      <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 2, mb: 3, flexWrap: "wrap" }}>
        <Box>
          <Typography sx={{ color: "primary.main", fontSize: 10, fontWeight: 800, letterSpacing: 1.8 }}>AQUAMART MANAGEMENT</Typography>
          <Typography component="h1" sx={{ mt: 0.75, fontSize: { xs: 26, md: 32 }, fontWeight: 900 }}>Admin Dashboard</Typography>
          <Typography sx={{ mt: 0.5, color: "text.secondary", fontSize: 14 }}>Monitor store performance and daily operations.</Typography>
          {lastUpdated && <Typography sx={{ mt: 1, color: "text.disabled", fontSize: 12 }}>Last updated: {lastUpdated.toLocaleTimeString("en-IN")}</Typography>}
        </Box>
        <Box sx={{ display: "flex", gap: 1 }}>
          <Button variant="outlined" startIcon={<RefreshOutlined />} onClick={() => fetchDashboard(true)} disabled={refreshing}>Refresh</Button>
          <Button component={Link} to="/admin/products" variant="contained" startIcon={<AddIcon />}>Add Product</Button>
        </Box>
      </Box>

      {error && <Alert severity="error" sx={{ mb: 3 }}>{error}</Alert>}

      <Grid container spacing={2.5}>
        {cards.map((card) => (
          <Grid size={{ xs: 12, sm: 6, md: 4 }} key={card.title}>
            <Paper
              elevation={0}
              sx={{
                p: 2.5,
                height: "100%",
                border: "1px solid",
                borderColor: card.warning ? "secondary.light" : "divider",
                bgcolor: card.warning ? "#fff7ed" : "white",
                borderRadius: 4,
                boxShadow: "0 4px 18px rgba(15, 23, 42, 0.04)",
                transition: "transform 0.25s cubic-bezier(0.16, 1, 0.3, 1), box-shadow 0.25s ease",
                "&:hover": {
                  transform: "translateY(-4px)",
                  boxShadow: "0 16px 30px -10px rgba(2, 132, 199, 0.16)",
                },
              }}
            >
              <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <Typography sx={{ color: "text.secondary", fontSize: 13, fontWeight: 700 }}>{card.title}</Typography>
                <Avatar
                  sx={{
                    bgcolor: card.warning ? "rgba(249, 115, 22, 0.14)" : "rgba(2, 132, 199, 0.12)",
                    color: card.warning ? "secondary.main" : "primary.main",
                    width: 44,
                    height: 44,
                  }}
                >
                  <card.icon />
                </Avatar>
              </Box>
              <Typography sx={{ mt: 1.5, fontFamily: '"Outfit", sans-serif', fontSize: 30, fontWeight: 900, overflowWrap: "anywhere" }}>{card.value}</Typography>
              <Typography sx={{ mt: 0.5, color: "text.secondary", fontSize: 12 }}>{card.subtitle}</Typography>
              {card.link && <Button component={Link} to={card.link} size="small" endIcon={<ArrowForward />} sx={{ mt: 1.5, px: 0 }}>View details</Button>}
            </Paper>
          </Grid>
        ))}
      </Grid>

      <Paper elevation={0} sx={{ mt: 3, p: { xs: 2, md: 3 }, border: "1px solid", borderColor: "divider", borderRadius: 4, boxShadow: "0 4px 18px rgba(15, 23, 42, 0.04)" }}>
        <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "center", mb: 2 }}>
          <Box>
            <Typography sx={{ fontWeight: 900, fontSize: 18 }}>Recent Orders</Typography>
            <Typography sx={{ mt: 0.5, color: "text.secondary", fontSize: 13 }}>Latest customer orders</Typography>
          </Box>
          <Button component={Link} to="/admin/orders" endIcon={<ArrowForward />}>View all</Button>
        </Box>
        {recentOrders.length === 0 ? (
          <Alert severity="info">No orders found yet.</Alert>
        ) : (
          <TableContainer sx={{ overflowX: "auto" }}>
            <Table sx={{ minWidth: 780 }}>
              <TableHead>
                <TableRow>
                  {["Order ID", "Customer", "Date", "Amount", "Payment", "Status"].map((head) => (
                    <TableCell key={head} sx={{ fontWeight: 800, bgcolor: "#f8fafc" }}>{head}</TableCell>
                  ))}
                </TableRow>
              </TableHead>
              <TableBody>
                {recentOrders.map((order) => (
                  <TableRow key={order._id} hover>
                    <TableCell><Typography sx={{ fontWeight: 800 }}>{order.orderReference}</Typography></TableCell>
                    <TableCell>
                      <Typography sx={{ fontWeight: 700, fontSize: 13 }}>{order.user?.name || "Customer"}</Typography>
                      <Typography sx={{ color: "text.secondary", fontSize: 12 }}>{order.user?.email || "-"}</Typography>
                    </TableCell>
                    <TableCell>{formatDate(order.createdAt)}</TableCell>
                    <TableCell sx={{ fontWeight: 800 }}>{formatAmount(order.totalAmount)}</TableCell>
                    <TableCell><Chip label={order.paymentStatus} size="small" color={statusColor(order.paymentStatus)} /></TableCell>
                    <TableCell><Chip label={order.orderStatus} size="small" color={statusColor(order.orderStatus)} /></TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>
        )}
      </Paper>
    </Container>
  );
}

export default AdminDashboard;
