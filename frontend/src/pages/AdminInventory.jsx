
import { useEffect, useState } from "react";
import api from "../services/api";
import { Alert, Box, Button, Container, Grid, MenuItem, Paper, Table, TableBody, TableCell, TableContainer, TableHead, TableRow, TextField, Typography, Chip } from "@mui/material";

function AdminInventory() {
  const [products, setProducts] = useState([]);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("all");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [stockValues, setStockValues] = useState({});

  const fetchProducts = async () => {
    try {
      setLoading(true);
      const response = await api.get("/products/admin/all");
      const data = response.data.data;

      const list = Array.isArray(data)
        ? data
        : data?.products || [];

      setProducts(list);

      const values = {};
      list.forEach((product) => {
        values[product._id] = product.stock;
      });

      setStockValues(values);
    } catch (err) {
      setError(
        err.response?.data?.message || "Failed to load inventory."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchProducts();
  }, []);

  const updateStock = async (productId) => {
    setError("");
    setSuccess("");

    const stock = Number(stockValues[productId]);

    if (!Number.isInteger(stock) || stock < 0) {
      setError("Stock must be a non-negative whole number.");
      return;
    }

    try {
      await api.put(`/products/${productId}`, { stock });
      setSuccess("Stock updated successfully.");
      await fetchProducts();
    } catch (err) {
      setError(
        err.response?.data?.message || "Unable to update stock."
      );
    }
  };

  const filteredProducts = products.filter((product) => {
    const matchesSearch = product.name
      .toLowerCase()
      .includes(search.toLowerCase());

    const matchesFilter =
      filter === "all" ||
      (filter === "low" && product.stock > 0 && product.stock <= 5) ||
      (filter === "out" && product.stock === 0) ||
      (filter === "available" && product.stock > 5);

    return matchesSearch && matchesFilter;
  });

  const lowStock = products.filter(
    (product) => product.stock > 0 && product.stock <= 5
  ).length;

  const outOfStock = products.filter(
    (product) => product.stock === 0
  ).length;

  return (
    <Container maxWidth="xl" sx={{ py: 4 }}>
      <Typography component="h1" sx={{ mb: 0.5, fontSize: { xs: 26, md: 32 }, fontWeight: 900 }}>Inventory Management</Typography>
      <Typography sx={{ mb: 3, color: "text.secondary" }}>Monitor and update product stock.</Typography>
      <Grid container spacing={2} sx={{ mb: 3 }}>
        {[["Total Products", products.length], ["Low Stock", lowStock], ["Out of Stock", outOfStock]].map(([label, value]) => (
          <Grid size={{ xs: 12, sm: 4 }} key={label}><Paper elevation={0} sx={{ p: 2.5, border: "1px solid", borderColor: "divider", borderRadius: 3 }}><Typography color="text.secondary" fontSize={13}>{label}</Typography><Typography sx={{ mt: 1, fontSize: 28, fontWeight: 900 }}>{value}</Typography></Paper></Grid>
        ))}
      </Grid>
      {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}
      {success && <Alert severity="success" sx={{ mb: 2 }}>{success}</Alert>}
      <Box sx={{ display: "flex", gap: 1.5, mb: 2, flexWrap: "wrap" }}>
        <TextField type="search" placeholder="Search product..." value={search} onChange={(e) => setSearch(e.target.value)} />
        <TextField select value={filter} onChange={(e) => setFilter(e.target.value)} sx={{ minWidth: 180 }}>
          <MenuItem value="all">All Products</MenuItem><MenuItem value="available">Available Stock</MenuItem><MenuItem value="low">Low Stock</MenuItem><MenuItem value="out">Out of Stock</MenuItem>
        </TextField>
      </Box>
      <Paper elevation={0} sx={{ border: "1px solid", borderColor: "divider", borderRadius: 3, overflow: "hidden" }}>
        {loading ? <Typography align="center" sx={{ py: 5 }}>Loading inventory...</Typography> : (
          <TableContainer sx={{ overflowX: "auto" }}>
            <Table sx={{ minWidth: 720 }}>
              <TableHead><TableRow>{["Product", "Category", "Current Stock", "Status", "Update Stock"].map((h) => <TableCell key={h} sx={{ fontWeight: 800 }}>{h}</TableCell>)}</TableRow></TableHead>
              <TableBody>
                {filteredProducts.map((product) => (
                  <TableRow key={product._id} hover>
                    <TableCell sx={{ fontWeight: 800 }}>{product.name}</TableCell>
                    <TableCell>{product.category?.name || "Uncategorized"}</TableCell>
                    <TableCell>{product.stock} {product.unit}</TableCell>
                    <TableCell><Chip size="small" color={product.stock === 0 ? "error" : product.stock <= 5 ? "warning" : "success"} label={product.stock === 0 ? "Out of Stock" : product.stock <= 5 ? "Low Stock" : "Available"} /></TableCell>
                    <TableCell><Box sx={{ display: "flex", gap: 1 }}>
                      <TextField type="number" size="small" inputProps={{ min: 0, step: 1 }} value={stockValues[product._id] ?? ""} onChange={(e) => setStockValues((prev) => ({ ...prev, [product._id]: e.target.value }))} sx={{ width: 100 }} />
                      <Button variant="contained" size="small" onClick={() => updateStock(product._id)}>Save</Button>
                    </Box></TableCell>
                  </TableRow>
                ))}
                {filteredProducts.length === 0 && <TableRow><TableCell colSpan={5} align="center">No products found.</TableCell></TableRow>}
              </TableBody>
            </Table>
          </TableContainer>
        )}
      </Paper>
    </Container>
  );
}

export default AdminInventory;
