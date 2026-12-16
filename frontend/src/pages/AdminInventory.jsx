
import { useCallback, useEffect, useMemo, useState } from "react";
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

import RefreshIcon from "@mui/icons-material/Refresh";
import AddIcon from "@mui/icons-material/Add";
import InventoryIcon from "@mui/icons-material/Inventory";
import WarningAmberIcon from "@mui/icons-material/WarningAmber";
import EventBusyIcon from "@mui/icons-material/EventBusy";
import EventAvailableIcon from "@mui/icons-material/EventAvailable";

const initialForm = {
  productId: "",
  batchNumber: "",
  quantity: "",
  purchaseDate: new Date().toISOString().slice(0, 10),
  expiryDate: "",
};

function AdminInventory() {
  const [products, setProducts] = useState([]);
  const [batches, setBatches] = useState([]);
  const [summary, setSummary] = useState({
    expiredBatches: 0,
    expiringSoonBatches: 0,
    freshBatches: 0,
    expiredUnits: 0,
    expiringSoonUnits: 0,
  });

  const [formData, setFormData] = useState(initialForm);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("all");

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  // Fetch products, batches and expiry overview
  const fetchInventory = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const [productResponse, batchResponse, expiryResponse] =
        await Promise.all([
          api.get("/products/admin/all"),
          api.get("/inventory/batches"),
          api.get("/inventory/expiry"),
        ]);

      const productData = productResponse.data.data;

      const productList = Array.isArray(productData)
        ? productData
        : productData?.products || [];

      const batchData = batchResponse.data.data;

      const batchList = Array.isArray(batchData)
        ? batchData
        : batchData?.batches || [];

      const expiryData = expiryResponse.data.data;

      setProducts(productList);
      setBatches(batchList);
      setSummary(
        expiryData?.summary || {
          expiredBatches: 0,
          expiringSoonBatches: 0,
          freshBatches: 0,
          expiredUnits: 0,
          expiringSoonUnits: 0,
        }
      );
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Failed to load inventory."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchInventory();
  }, [fetchInventory]);

  // Total stock from products
  const totalStock = useMemo(
    () =>
      products.reduce(
        (total, product) => total + Number(product.stock || 0),
        0
      ),
    [products]
  );

  // Search and expiry filter
  const filteredBatches = useMemo(() => {
    return batches.filter((batch) => {
      const productName = batch.product?.name || "";
      const batchNumber = batch.batchNumber || "";

      const matchesSearch =
        productName.toLowerCase().includes(search.toLowerCase()) ||
        batchNumber.toLowerCase().includes(search.toLowerCase());

      const matchesFilter =
        filter === "all" ||
        batch.expiryStatus === filter;

      return matchesSearch && matchesFilter;
    });
  }, [batches, search, filter]);

  // Add batch
  const handleSubmit = async (event) => {
    event.preventDefault();

    setError("");
    setSuccess("");

    const quantity = Number(formData.quantity);

    if (!formData.productId) {
      setError("Please select a product.");
      return;
    }

    if (!formData.batchNumber.trim()) {
      setError("Batch number is required.");
      return;
    }

    if (!Number.isInteger(quantity) || quantity < 1) {
      setError("Quantity must be a positive whole number.");
      return;
    }

    if (!formData.purchaseDate || !formData.expiryDate) {
      setError("Purchase date and expiry date are required.");
      return;
    }

    if (formData.expiryDate < formData.purchaseDate) {
      setError("Expiry date cannot be before purchase date.");
      return;
    }

    try {
      setSaving(true);

      await api.post("/inventory/batches", {
        productId: formData.productId,
        batchNumber: formData.batchNumber.trim(),
        quantity,
        purchaseDate: formData.purchaseDate,
        expiryDate: formData.expiryDate,
      });

      setSuccess("New inventory batch added successfully.");
      setFormData(initialForm);

      await fetchInventory();
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Unable to add inventory batch."
      );
    } finally {
      setSaving(false);
    }
  };

  // Status display
  const getStatusColor = (status) => {
    if (status === "Expired") return "error";
    if (status === "Expiring Soon") return "warning";
    return "success";
  };

  const formatDate = (date) => {
    if (!date) return "-";

    return new Date(date).toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  };

  const summaryCards = [
    {
      label: "Total Products",
      value: products.length,
      icon: <InventoryIcon />,
      color: "#1976d2",
    },
    {
      label: "Total Stock Units",
      value: totalStock.toLocaleString("en-IN"),
      icon: <InventoryIcon />,
      color: "#00897b",
    },
    {
      label: "Expired Batches",
      value: summary.expiredBatches,
      subtitle: `${summary.expiredUnits} units`,
      icon: <EventBusyIcon />,
      color: "#d32f2f",
    },
    {
      label: "Expiring Soon",
      value: summary.expiringSoonBatches,
      subtitle: `${summary.expiringSoonUnits} units`,
      icon: <WarningAmberIcon />,
      color: "#ed8c02",
    },
    {
      label: "Fresh Batches",
      value: summary.freshBatches,
      icon: <EventAvailableIcon />,
      color: "#2e7d32",
    },
  ];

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
            Inventory Management
          </Typography>

          <Typography color="text.secondary" sx={{ mt: 0.5 }}>
            Manage product batches and monitor expiry dates.
          </Typography>
        </Box>

        <Button
          variant="outlined"
          startIcon={<RefreshIcon />}
          onClick={fetchInventory}
          disabled={loading}
        >
          Refresh
        </Button>
      </Stack>

      {/* Alerts */}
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

      {/* Summary */}
      <Grid container spacing={2} sx={{ mb: 3 }}>
        {summaryCards.map((card) => (
          <Grid
            key={card.label}
            size={{ xs: 12, sm: 6, md: 4, lg: 2.4 }}
          >
            <Paper
              elevation={0}
              sx={{
                p: 2.5,
                height: "100%",
                border: "1px solid",
                borderColor: "divider",
                borderRadius: 3,
              }}
            >
              <Stack
                direction="row"
                justifyContent="space-between"
                alignItems="center"
              >
                <Box>
                  <Typography
                    variant="body2"
                    color="text.secondary"
                  >
                    {card.label}
                  </Typography>

                  <Typography
                    sx={{
                      mt: 1,
                      fontSize: 27,
                      fontWeight: 900,
                    }}
                  >
                    {card.value}
                  </Typography>

                  {card.subtitle && (
                    <Typography
                      variant="caption"
                      color="text.secondary"
                    >
                      {card.subtitle}
                    </Typography>
                  )}
                </Box>

                <Box
                  sx={{
                    width: 44,
                    height: 44,
                    borderRadius: 2,
                    display: "flex",
                    justifyContent: "center",
                    alignItems: "center",
                    color: card.color,
                    bgcolor: `${card.color}14`,
                  }}
                >
                  {card.icon}
                </Box>
              </Stack>
            </Paper>
          </Grid>
        ))}
      </Grid>

      {/* Expiry Alerts */}
      {summary.expiredUnits > 0 && (
        <Alert severity="error" sx={{ mb: 2 }}>
          {summary.expiredUnits} expired stock units detected.
          These batches must not be sold.
        </Alert>
      )}

      {summary.expiringSoonUnits > 0 && (
        <Alert severity="warning" sx={{ mb: 3 }}>
          {summary.expiringSoonUnits} stock units are expiring
          within 3 days.
        </Alert>
      )}

      {/* Add New Batch */}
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
          alignItems="center"
          spacing={1}
          sx={{ mb: 2.5 }}
        >
          <AddIcon color="primary" />

          <Typography variant="h6" fontWeight={800}>
            Add New Stock Batch
          </Typography>
        </Stack>

        <Box component="form" onSubmit={handleSubmit}>
          <Grid container spacing={2}>
            <Grid size={{ xs: 12, md: 4 }}>
              <TextField
                select
                fullWidth
                label="Select Product"
                value={formData.productId}
                onChange={(e) =>
                  setFormData((prev) => ({
                    ...prev,
                    productId: e.target.value,
                  }))
                }
                required
              >
                {products.map((product) => (
                  <MenuItem
                    key={product._id}
                    value={product._id}
                  >
                    {product.name}
                  </MenuItem>
                ))}
              </TextField>
            </Grid>

            <Grid size={{ xs: 12, md: 4 }}>
              <TextField
                fullWidth
                label="Batch Number"
                placeholder="Example: VAN-2026-001"
                value={formData.batchNumber}
                onChange={(e) =>
                  setFormData((prev) => ({
                    ...prev,
                    batchNumber: e.target.value,
                  }))
                }
                inputProps={{ maxLength: 50 }}
                required
              />
            </Grid>

            <Grid size={{ xs: 12, md: 4 }}>
              <TextField
                fullWidth
                type="number"
                label="Quantity"
                placeholder="Enter quantity"
                value={formData.quantity}
                onChange={(e) =>
                  setFormData((prev) => ({
                    ...prev,
                    quantity: e.target.value,
                  }))
                }
                inputProps={{
                  min: 1,
                  step: 1,
                }}
                required
              />
            </Grid>

            <Grid size={{ xs: 12, md: 6 }}>
              <TextField
                fullWidth
                type="date"
                label="Purchase Date"
                value={formData.purchaseDate}
                onChange={(e) =>
                  setFormData((prev) => ({
                    ...prev,
                    purchaseDate: e.target.value,
                  }))
                }
                InputLabelProps={{ shrink: true }}
                required
              />
            </Grid>

            <Grid size={{ xs: 12, md: 6 }}>
              <TextField
                fullWidth
                type="date"
                label="Expiry Date"
                value={formData.expiryDate}
                onChange={(e) =>
                  setFormData((prev) => ({
                    ...prev,
                    expiryDate: e.target.value,
                  }))
                }
                InputLabelProps={{ shrink: true }}
                inputProps={{
                  min: formData.purchaseDate,
                }}
                required
              />
            </Grid>

            <Grid size={{ xs: 12 }}>
              <Button
                type="submit"
                variant="contained"
                size="large"
                startIcon={
                  saving ? (
                    <CircularProgress
                      size={18}
                      color="inherit"
                    />
                  ) : (
                    <AddIcon />
                  )
                }
                disabled={saving || products.length === 0}
              >
                {saving ? "Adding Batch..." : "Add Stock Batch"}
              </Button>
            </Grid>
          </Grid>
        </Box>
      </Paper>

      {/* Batch List */}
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
          <Typography variant="h6" fontWeight={800}>
            Inventory Batches
          </Typography>

          <Typography
            variant="body2"
            color="text.secondary"
          >
            View batch quantities and expiry status.
          </Typography>

          <Stack
            direction={{ xs: "column", sm: "row" }}
            spacing={1.5}
            sx={{ mt: 2 }}
          >
            <TextField
              fullWidth
              size="small"
              placeholder="Search product or batch number..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />

            <TextField
              select
              size="small"
              value={filter}
              onChange={(e) => setFilter(e.target.value)}
              sx={{
                minWidth: { xs: "100%", sm: 190 },
              }}
            >
              <MenuItem value="all">All Batches</MenuItem>
              <MenuItem value="Fresh">Fresh</MenuItem>
              <MenuItem value="Expiring Soon">
                Expiring Soon
              </MenuItem>
              <MenuItem value="Expired">Expired</MenuItem>
            </TextField>
          </Stack>
        </Box>

        <Divider />

        {loading ? (
          <Box sx={{ py: 6, textAlign: "center" }}>
            <CircularProgress />
            <Typography color="text.secondary" sx={{ mt: 1 }}>
              Loading batches...
            </Typography>
          </Box>
        ) : (
          <TableContainer sx={{ overflowX: "auto" }}>
            <Table sx={{ minWidth: 950 }}>
              <TableHead>
                <TableRow sx={{ bgcolor: "action.hover" }}>
                  {[
                    "Product",
                    "Batch Number",
                    "Quantity",
                    "Remaining",
                    "Purchase Date",
                    "Expiry Date",
                    "Status",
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
                {filteredBatches.map((batch) => (
                  <TableRow key={batch._id} hover>
                    <TableCell>
                      <Typography fontWeight={700}>
                        {batch.product?.name || "Product unavailable"}
                      </Typography>
                    </TableCell>

                    <TableCell>{batch.batchNumber}</TableCell>

                    <TableCell>
                      {batch.quantity}{" "}
                      {batch.product?.unit || ""}
                    </TableCell>

                    <TableCell>
                      <Typography fontWeight={800}>
                        {batch.remainingQuantity}{" "}
                        {batch.product?.unit || ""}
                      </Typography>
                    </TableCell>

                    <TableCell>
                      {formatDate(batch.purchaseDate)}
                    </TableCell>

                    <TableCell>
                      {formatDate(batch.expiryDate)}
                    </TableCell>

                    <TableCell>
                      <Chip
                        size="small"
                        label={batch.expiryStatus}
                        color={getStatusColor(batch.expiryStatus)}
                      />
                    </TableCell>
                  </TableRow>
                ))}

                {filteredBatches.length === 0 && (
                  <TableRow>
                    <TableCell
                      colSpan={7}
                      align="center"
                      sx={{ py: 5 }}
                    >
                      No inventory batches found.
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </TableContainer>
        )}

        <Box sx={{ p: 2 }}>
          <Typography
            variant="body2"
            color="text.secondary"
          >
            Showing {filteredBatches.length} of {batches.length} batches
          </Typography>
        </Box>
      </Paper>
    </Container>
  );
}

export default AdminInventory;
