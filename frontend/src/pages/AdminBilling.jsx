
import { useCallback, useEffect, useState } from "react";
import api from "../services/api";

import {
  Alert,
  Box,
  Button,
  Chip,
  CircularProgress,
  Container,
  Divider,
  Grid,
  MenuItem,
  Paper,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  TextField,
  Typography,
} from "@mui/material";

import ReceiptLongIcon from "@mui/icons-material/ReceiptLong";
import SaveIcon from "@mui/icons-material/Save";
import RefreshIcon from "@mui/icons-material/Refresh";
import SettingsIcon from "@mui/icons-material/Settings";

const initialSettings = {
  businessName: "AquaMart Seafood Store",
  businessAddress: "Chennai, Tamil Nadu, India",
  gstin: "33ABCDE1234F1Z5",
  state: "Tamil Nadu",
  invoicePrefix: "AM",
  gstPercentage: 5,
  isGstEnabled: true,
};

function AdminBilling() {
  const [settings, setSettings] = useState(initialSettings);
  const [orders, setOrders] = useState([]);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const fetchBillingData = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const [settingsResponse, ordersResponse] = await Promise.all([
        api.get("/invoice-settings"),
        api.get("/orders/admin/all"),
      ]);

      const settingsData = settingsResponse.data.data;
      const ordersData = ordersResponse.data.data;

      setSettings({
        ...initialSettings,
        ...(settingsData || {}),
      });

      const orderList = Array.isArray(ordersData)
        ? ordersData
        : ordersData?.orders || [];

      setOrders(orderList);
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Failed to load billing information."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchBillingData();
  }, [fetchBillingData]);

  const handleChange = (event) => {
    const { name, value } = event.target;

    setSettings((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  const handleSaveSettings = async (event) => {
    event.preventDefault();

    setError("");
    setSuccess("");

    const gstPercentage = Number(settings.gstPercentage);

    if (
      !Number.isFinite(gstPercentage) ||
      gstPercentage < 0 ||
      gstPercentage > 100
    ) {
      setError("GST percentage must be between 0 and 100.");
      return;
    }

    if (!settings.businessName.trim()) {
      setError("Business name is required.");
      return;
    }

    if (!settings.invoicePrefix.trim()) {
      setError("Invoice prefix is required.");
      return;
    }

    try {
      setSaving(true);

      const response = await api.put("/invoice-settings", {
        ...settings,
        gstPercentage,
      });

      setSettings((prev) => ({
        ...prev,
        ...(response.data.data || {}),
      }));

      setSuccess("Billing settings updated successfully.");
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Unable to update billing settings."
      );
    } finally {
      setSaving(false);
    }
  };

  const invoiceOrders = orders.filter(
    (order) => order.invoice?.invoiceNumber
  );

  const formatCurrency = (amount) =>
    `₹${Number(amount || 0).toLocaleString("en-IN", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })}`;

  const formatDate = (date) => {
    if (!date) return "-";

    return new Date(date).toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  };

  const getInvoiceColor = (type) =>
    type === "GST" ? "success" : "default";

  return (
    <Container maxWidth="xl" sx={{ py: { xs: 2, md: 4 } }}>
      {/* Header */}
      <Stack
        direction={{ xs: "column", sm: "row" }}
        justifyContent="space-between"
        alignItems={{ xs: "flex-start", sm: "center" }}
        spacing={2}
        sx={{ mb: 3 }}
      >
        <Box>
          <Typography
            component="h1"
            sx={{
              fontSize: { xs: 25, md: 32 },
              fontWeight: 900,
            }}
          >
            Billing Management
          </Typography>

          <Typography color="text.secondary" sx={{ mt: 0.5 }}>
            Manage GST settings and customer invoices.
          </Typography>
        </Box>

        <Button
          variant="outlined"
          startIcon={<RefreshIcon />}
          onClick={fetchBillingData}
          disabled={loading}
        >
          Refresh
        </Button>
      </Stack>

      {error && (
        <Alert
          severity="error"
          sx={{ mb: 2 }}
          onClose={() => setError("")}
        >
          {error}
        </Alert>
      )}

      {success && (
        <Alert
          severity="success"
          sx={{ mb: 2 }}
          onClose={() => setSuccess("")}
        >
          {success}
        </Alert>
      )}

      {/* GST Settings */}
      <Paper
        elevation={0}
        sx={{
          p: { xs: 2, md: 3 },
          mb: 3,
          border: "1px solid",
          borderColor: "divider",
          borderRadius: 3,
        }}
      >
        <Stack
          direction="row"
          spacing={1}
          alignItems="center"
          sx={{ mb: 2.5 }}
        >
          <SettingsIcon color="primary" />

          <Typography variant="h6" fontWeight={800}>
            GST & Invoice Settings
          </Typography>
        </Stack>

        <Box component="form" onSubmit={handleSaveSettings}>
          <Grid container spacing={2}>
            <Grid size={{ xs: 12, md: 6 }}>
              <TextField
                fullWidth
                label="Business Name"
                name="businessName"
                value={settings.businessName}
                onChange={handleChange}
                required
              />
            </Grid>

            <Grid size={{ xs: 12, md: 6 }}>
              <TextField
                fullWidth
                label="GSTIN (Demo)"
                name="gstin"
                value={settings.gstin}
                onChange={handleChange}
              />
            </Grid>

            <Grid size={{ xs: 12 }}>
              <TextField
                fullWidth
                label="Business Address"
                name="businessAddress"
                value={settings.businessAddress}
                onChange={handleChange}
                multiline
                minRows={2}
              />
            </Grid>

            <Grid size={{ xs: 12, md: 4 }}>
              <TextField
                fullWidth
                label="State"
                name="state"
                value={settings.state}
                onChange={handleChange}
              />
            </Grid>

            <Grid size={{ xs: 12, md: 4 }}>
              <TextField
                fullWidth
                label="Invoice Prefix"
                name="invoicePrefix"
                value={settings.invoicePrefix}
                onChange={handleChange}
                required
              />
            </Grid>

            <Grid size={{ xs: 12, md: 4 }}>
              <TextField
                fullWidth
                type="number"
                label="GST Percentage (%)"
                name="gstPercentage"
                value={settings.gstPercentage}
                onChange={handleChange}
                inputProps={{
                  min: 0,
                  max: 100,
                  step: 0.01,
                }}
                required
              />
            </Grid>

            <Grid size={{ xs: 12, md: 6 }}>
              <TextField
                select
                fullWidth
                label="GST Configuration"
                name="isGstEnabled"
                value={settings.isGstEnabled ? "true" : "false"}
                onChange={(e) =>
                  setSettings((prev) => ({
                    ...prev,
                    isGstEnabled: e.target.value === "true",
                  }))
                }
              >
                <MenuItem value="true">Enabled</MenuItem>
                <MenuItem value="false">Disabled</MenuItem>
              </TextField>
            </Grid>

            <Grid size={{ xs: 12 }}>
              <Button
                type="submit"
                variant="contained"
                size="large"
                startIcon={
                  saving ? (
                    <CircularProgress size={18} color="inherit" />
                  ) : (
                    <SaveIcon />
                  )
                }
                disabled={saving}
              >
                {saving ? "Saving..." : "Save Billing Settings"}
              </Button>
            </Grid>
          </Grid>
        </Box>
      </Paper>

      {/* Invoice List */}
      <Paper
        elevation={0}
        sx={{
          border: "1px solid",
          borderColor: "divider",
          borderRadius: 3,
          overflow: "hidden",
        }}
      >
        <Box sx={{ p: 2.5 }}>
          <Stack
            direction="row"
            alignItems="center"
            spacing={1}
          >
            <ReceiptLongIcon color="primary" />

            <Typography variant="h6" fontWeight={800}>
              Customer Invoices
            </Typography>
          </Stack>

          <Typography
            variant="body2"
            color="text.secondary"
            sx={{ mt: 0.5 }}
          >
            View invoices generated for customer orders.
          </Typography>
        </Box>

        <Divider />

        {loading ? (
          <Box sx={{ py: 6, textAlign: "center" }}>
            <CircularProgress />
            <Typography color="text.secondary" sx={{ mt: 1 }}>
              Loading invoices...
            </Typography>
          </Box>
        ) : (
          <TableContainer sx={{ overflowX: "auto" }}>
            <Table sx={{ minWidth: 850 }}>
              <TableHead>
                <TableRow sx={{ bgcolor: "action.hover" }}>
                  {[
                    "Invoice Number",
                    "Order Reference",
                    "Customer",
                    "Invoice Type",
                    "Taxable Amount",
                    "GST Amount",
                    "Total Amount",
                    "Date",
                  ].map((heading) => (
                    <TableCell
                      key={heading}
                      sx={{ fontWeight: 800 }}
                    >
                      {heading}
                    </TableCell>
                  ))}
                </TableRow>
              </TableHead>

              <TableBody>
                {invoiceOrders.map((order) => (
                  <TableRow key={order._id} hover>
                    <TableCell>
                      <Typography fontWeight={700}>
                        {order.invoice.invoiceNumber}
                      </Typography>
                    </TableCell>

                    <TableCell>
                      {order.orderReference}
                    </TableCell>

                    <TableCell>
                      {order.user?.name || "Customer"}
                    </TableCell>

                    <TableCell>
                      <Chip
                        size="small"
                        label={
                          order.invoice.invoiceType === "GST"
                            ? "GST Invoice"
                            : "Without GST"
                        }
                        color={getInvoiceColor(
                          order.invoice.invoiceType
                        )}
                      />
                    </TableCell>

                    <TableCell>
                      {formatCurrency(
                        order.invoice.taxableAmount
                      )}
                    </TableCell>

                    <TableCell>
                      {formatCurrency(
                        order.invoice.gstAmount
                      )}
                    </TableCell>

                    <TableCell>
                      <Typography fontWeight={800}>
                        {formatCurrency(
                          order.invoice.totalAmount
                        )}
                      </Typography>
                    </TableCell>

                    <TableCell>
                      {formatDate(order.invoice.generatedAt)}
                    </TableCell>
                  </TableRow>
                ))}

                {invoiceOrders.length === 0 && (
                  <TableRow>
                    <TableCell colSpan={8} align="center">
                      <Box sx={{ py: 5 }}>
                        <ReceiptLongIcon
                          sx={{
                            fontSize: 42,
                            color: "text.disabled",
                          }}
                        />

                        <Typography
                          fontWeight={700}
                          sx={{ mt: 1 }}
                        >
                          No invoices generated yet
                        </Typography>

                        <Typography
                          variant="body2"
                          color="text.secondary"
                        >
                          Customer invoices will appear here once
                          orders are placed.
                        </Typography>
                      </Box>
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </TableContainer>
        )}
      </Paper>
    </Container>
  );
}

export default AdminBilling;
