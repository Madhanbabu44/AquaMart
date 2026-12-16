import { useCallback, useEffect, useState } from "react";
import {
  Alert,
  Avatar,
  Box,
  Button,
  Container,
  Grid,
  Paper,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  TextField,
  Typography,
  CircularProgress,
} from "@mui/material";
import {
  DownloadOutlined,
  AttachMoneyOutlined,
  ShoppingBagOutlined,
  CheckCircle,
  PendingActions,
  Cancel,
} from "@mui/icons-material";
import { BarChart, PieChart } from "@mui/x-charts";
import api from "../services/api";

function AdminReports() {
  const [report, setReport] = useState({ summary: {}, salesTrend: [], topProducts: [] });
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const fetchReport = useCallback(async () => {
    try {
      setLoading(true);
      setError("");
      const params = {};
      if (startDate) params.startDate = startDate;
      if (endDate) params.endDate = endDate;
      const response = await api.get("/reports/sales", { params });
      setReport({
        summary: response.data.data?.summary || {},
        salesTrend: response.data.data?.salesTrend || [],
        topProducts: response.data.data?.topProducts || [],
      });
    } catch (err) {
      setError(err.response?.data?.message || "Unable to load sales report.");
    } finally {
      setLoading(false);
    }
  }, [startDate, endDate]);

  useEffect(() => { fetchReport(); }, [fetchReport]);

  const formatAmount = (amount) => Number(amount || 0).toLocaleString("en-IN", {
    style: "currency", currency: "INR", maximumFractionDigits: 2,
  });
  const formatDate = (item) => new Date(item._id.year, item._id.month - 1, item._id.day).toLocaleDateString("en-IN", {
    day: "2-digit", month: "short",
  });

  const exportCSV = () => {
    const rows = [
      ["AquaMart Sales Report"], ["Start Date", startDate || "All"], ["End Date", endDate || "All"], [],
      ["Summary"], ["Total Orders", report.summary.totalOrders || 0], ["Paid Orders", report.summary.paidOrders || 0],
      ["Pending Payments", report.summary.pendingPayments || 0], ["Failed Payments", report.summary.failedPayments || 0],
      ["Total Revenue", report.summary.totalRevenue || 0], [], ["Daily Sales"], ["Date", "Orders", "Revenue"],
      ...report.salesTrend.map((item) => [formatDate(item), item.orders, item.revenue]),
    ];
    const csv = rows.map((row) => row.map((cell) => `"${String(cell ?? "").replace(/"/g, '""')}"`).join(",")).join("\n");
    const url = URL.createObjectURL(new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8;" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = "aquamart-sales-report.csv";
    link.click();
    URL.revokeObjectURL(url);
  };

  const cards = [
    { title: "Total Revenue", value: formatAmount(report.summary.totalRevenue), icon: AttachMoneyOutlined, description: "Successfully paid orders" },
    { title: "Total Orders", value: report.summary.totalOrders ?? 0, icon: ShoppingBagOutlined, description: "Orders in selected period" },
    { title: "Paid Orders", value: report.summary.paidOrders ?? 0, icon: CheckCircle, description: "Successfully paid" },
    { title: "Pending Payments", value: report.summary.pendingPayments ?? 0, icon: PendingActions, description: "Awaiting payment" },
    { title: "Failed Payments", value: report.summary.failedPayments ?? 0, icon: Cancel, description: "Payment not completed" },
  ];

  if (loading) return <Box sx={{ minHeight: "70vh", display: "grid", placeItems: "center" }}><CircularProgress /></Box>;

  return (
    <Container maxWidth="xl" sx={{ py: 4 }}>
      <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 2, mb: 3, flexWrap: "wrap" }}>
        <Box>
          <Typography sx={{ color: "primary.main", fontSize: 10, fontWeight: 800, letterSpacing: 1.8 }}>AQUAMART ANALYTICS</Typography>
          <Typography component="h1" sx={{ mt: 0.75, fontSize: { xs: 26, md: 32 }, fontWeight: 900 }}>Reports & Analytics</Typography>
          <Typography sx={{ mt: 0.5, color: "text.secondary", fontSize: 14 }}>Track sales performance and store revenue.</Typography>
        </Box>
        <Button variant="contained" startIcon={<DownloadOutlined />} onClick={exportCSV} disabled={Boolean(error)}>Export CSV</Button>
      </Box>

      <Paper elevation={0} sx={{ p: 2, mb: 3, border: "1px solid", borderColor: "divider", borderRadius: 3 }}>
        <Box sx={{ display: "flex", alignItems: "center", gap: 1.5, flexWrap: "wrap" }}>
          <TextField type="date" label="Start Date" value={startDate} onChange={(e) => setStartDate(e.target.value)} InputLabelProps={{ shrink: true }} />
          <TextField type="date" label="End Date" value={endDate} onChange={(e) => setEndDate(e.target.value)} InputLabelProps={{ shrink: true }} />
          <Button variant="contained" onClick={fetchReport}>Apply Filter</Button>
          <Button variant="outlined" onClick={() => { setStartDate(""); setEndDate(""); }}>Reset</Button>
        </Box>
      </Paper>

      {error && <Alert severity="error" sx={{ mb: 3 }}>{error}</Alert>}

      <Grid container spacing={2}>
        {cards.map((card) => (
          <Grid size={{ xs: 12, sm: 6, md: cards.length === 5 ? 2.4 : 3 }} key={card.title}>
            <Paper elevation={0} sx={{ p: 2.5, height: "100%", border: "1px solid", borderColor: "divider", borderRadius: 3 }}>
              <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <Typography sx={{ color: "text.secondary", fontSize: 13, fontWeight: 700 }}>{card.title}</Typography>
                <Avatar sx={{ bgcolor: "#e8f4f1", color: "primary.main" }}><card.icon /></Avatar>
              </Box>
              <Typography sx={{ mt: 1.5, fontSize: 24, fontWeight: 900, overflowWrap: "anywhere" }}>{card.value}</Typography>
              <Typography sx={{ mt: 0.5, color: "text.secondary", fontSize: 12 }}>{card.description}</Typography>
            </Paper>
          </Grid>
        ))}
      </Grid>

      <Grid container spacing={2} sx={{ mt: 0.5 }}>
        <Grid size={{ xs: 12, md: 8 }}>
          <Paper elevation={0} sx={{ p: 2.5, border: "1px solid", borderColor: "divider", borderRadius: 3 }}>
            <Typography sx={{ fontWeight: 900, fontSize: 18 }}>Daily Sales Overview</Typography>
            {report.salesTrend.length === 0 ? <Alert severity="info" sx={{ mt: 2 }}>No sales data available.</Alert> :
              <BarChart height={300} xAxis={[{ scaleType: "band", data: report.salesTrend.map(formatDate) }]} series={[{ data: report.salesTrend.map((item) => item.revenue || 0), label: "Revenue", color: "#087d72" }]} grid={{ horizontal: true }} borderRadius={8} />}
          </Paper>
        </Grid>
        <Grid size={{ xs: 12, md: 4 }}>
          <Paper elevation={0} sx={{ p: 2.5, border: "1px solid", borderColor: "divider", borderRadius: 3 }}>
            <Typography sx={{ fontWeight: 900, fontSize: 18 }}>Payment Status</Typography>
            <PieChart height={300} series={[{ data: [
              { id: 0, value: report.summary.paidOrders || 0, label: "Paid", color: "#087d72" },
              { id: 1, value: report.summary.pendingPayments || 0, label: "Pending", color: "#e8a45a" },
              { id: 2, value: report.summary.failedPayments || 0, label: "Failed", color: "#dc6b64" },
            ], innerRadius: 55, outerRadius: 100, paddingAngle: 3, cornerRadius: 6 }]} />
          </Paper>
        </Grid>
      </Grid>

      <Paper elevation={0} sx={{ mt: 3, p: 2.5, border: "1px solid", borderColor: "divider", borderRadius: 3 }}>
        <Typography sx={{ fontWeight: 900, fontSize: 18 }}>Best-Selling Products</Typography>
        {report.topProducts.length === 0 ? <Alert severity="info" sx={{ mt: 2 }}>No product sales available.</Alert> : (
          <Grid container spacing={2} sx={{ mt: 0.5 }}>
            <Grid size={{ xs: 12, md: 5 }}>
              <BarChart layout="horizontal" height={300} yAxis={[{ scaleType: "band", data: report.topProducts.map((item) => item.productName) }]} series={[{ data: report.topProducts.map((item) => item.quantitySold || 0), label: "Quantity", color: "#087d72" }]} borderRadius={8} grid={{ vertical: true }} />
            </Grid>
            <Grid size={{ xs: 12, md: 7 }}>
              <TableContainer>
                <Table>
                  <TableHead><TableRow>{["#", "Product", "Quantity", "Revenue"].map((head) => <TableCell key={head} sx={{ fontWeight: 800 }}>{head}</TableCell>)}</TableRow></TableHead>
                  <TableBody>{report.topProducts.map((item, index) => (
                    <TableRow key={item.productName}><TableCell>{index + 1}</TableCell><TableCell sx={{ fontWeight: 700 }}>{item.productName}</TableCell><TableCell>{item.quantitySold}</TableCell><TableCell sx={{ fontWeight: 800 }}>{formatAmount(item.revenue)}</TableCell></TableRow>
                  ))}</TableBody>
                </Table>
              </TableContainer>
            </Grid>
          </Grid>
        )}
      </Paper>
    </Container>
  );
}

export default AdminReports;
