import { useEffect, useState } from "react";
import {
  Alert,
  Box,
  Button,
  Chip,
  Container,
  Grid,
  MenuItem,
  Paper,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  TextField,
  Typography,
} from "@mui/material";
import api from "../services/api";

function AdminProducts() {
  const initialForm = {
    name: "",
    description: "",
    category: "",
    image: "",
    price: "",
    unit: "kg",
    stock: "",
    status: "active",
  };

  const [formData, setFormData] = useState(initialForm);
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [editingId, setEditingId] = useState(null);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const fetchData = async () => {
    try {
      setLoading(true);
      setError("");

      const [productResponse, categoryResponse] = await Promise.all([
        api.get("/products/admin/all"),
        api.get("/categories"),
      ]);

      const productData = productResponse.data.data;
      const categoryData = categoryResponse.data.data;

      setProducts(
        Array.isArray(productData) ? productData : productData?.products || []
      );
      setCategories(
        Array.isArray(categoryData) ? categoryData : categoryData?.categories || []
      );
    } catch (err) {
      setError(err.response?.data?.message || "Unable to load products.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const resetForm = () => {
    setFormData(initialForm);
    setEditingId(null);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setSuccess("");

    if (!formData.image) {
      setError("Enter a product image URL.");
      return;
    }

    try {
      setLoading(true);
      const payload = {
        ...formData,
        price: Number(formData.price),
        stock: Number(formData.stock),
      };

      if (editingId) {
        await api.put(`/products/${editingId}`, payload);
        setSuccess("Product updated successfully.");
      } else {
        await api.post("/products", payload);
        setSuccess("Product created successfully.");
      }

      resetForm();
      await fetchData();
    } catch (err) {
      setError(err.response?.data?.message || "Unable to save product.");
    } finally {
      setLoading(false);
    }
  };

  const handleEdit = (product) => {
    setEditingId(product._id);
    setFormData({
      name: product.name || "",
      description: product.description || "",
      category: product.category?._id || product.category || "",
      image: product.image || "",
      price: String(product.price ?? ""),
      unit: product.unit || "kg",
      stock: String(product.stock ?? ""),
      status: product.status || "active",
    });
    setError("");
    setSuccess("");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleDelete = async (productId) => {
    const confirmed = window.confirm("Are you sure you want to delete this product?");
    if (!confirmed) return;

    try {
      setError("");
      setSuccess("");
      await api.delete(`/products/${productId}`);
      setSuccess("Product deleted or deactivated successfully.");
      await fetchData();
    } catch (err) {
      setError(err.response?.data?.message || "Unable to delete product.");
    }
  };

  const filteredProducts = products.filter((product) =>
    product.name.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <Container maxWidth="xl" sx={{ py: 4 }}>
      <Box sx={{ mb: 3 }}>
        <Typography sx={{ color: "primary.main", fontSize: 10, fontWeight: 800, letterSpacing: 1.8 }}>
          AQUAMART ADMIN
        </Typography>
        <Typography component="h1" sx={{ mt: 0.75, fontSize: { xs: 26, md: 32 }, fontWeight: 900 }}>
          Product Management
        </Typography>
        <Typography sx={{ mt: 0.5, color: "text.secondary" }}>
          Manage your seafood products and inventory.
        </Typography>
      </Box>

      {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}
      {success && <Alert severity="success" sx={{ mb: 2 }}>{success}</Alert>}

      <Paper component="section" elevation={0} sx={{ p: { xs: 2, md: 3 }, mb: 3, border: "1px solid", borderColor: "divider", borderRadius: 3 }}>
        <Typography component="h2" sx={{ mb: 2, fontSize: 19, fontWeight: 900 }}>
          {editingId ? "Edit Product" : "Add New Product"}
        </Typography>
        <Box component="form" onSubmit={handleSubmit}>
          <Grid container spacing={2}>
            <Grid size={{ xs: 12, sm: 6, md: 4 }}>
              <TextField fullWidth label="Product Name" name="name" value={formData.name} onChange={handleChange} placeholder="Example: Fresh Vanjaram" required />
            </Grid>
            <Grid size={{ xs: 12, sm: 6, md: 4 }}>
              <TextField fullWidth select label="Category" name="category" value={formData.category} onChange={handleChange} required>
                <MenuItem value="">Select Category</MenuItem>
                {categories.map((category) => <MenuItem key={category._id} value={category._id}>{category.name}</MenuItem>)}
              </TextField>
            </Grid>
            <Grid size={{ xs: 12, sm: 6, md: 4 }}>
              <TextField fullWidth type="number" label="Price (₹)" name="price" inputProps={{ min: 0, step: "0.01" }} value={formData.price} onChange={handleChange} placeholder="850" required />
            </Grid>
            <Grid size={{ xs: 12, sm: 6, md: 4 }}>
              <TextField fullWidth select label="Unit" name="unit" value={formData.unit} onChange={handleChange}>
                <MenuItem value="kg">Kilogram (kg)</MenuItem>
                <MenuItem value="gram">Gram</MenuItem>
                <MenuItem value="piece">Piece</MenuItem>
              </TextField>
            </Grid>
            <Grid size={{ xs: 12, sm: 6, md: 4 }}>
              <TextField fullWidth type="number" label="Stock Quantity" name="stock" inputProps={{ min: 0, step: 1 }} value={formData.stock} onChange={handleChange} placeholder="25" required />
            </Grid>
            <Grid size={{ xs: 12, sm: 6, md: 4 }}>
              <TextField fullWidth select label="Product Status" name="status" value={formData.status} onChange={handleChange}>
                <MenuItem value="active">Active</MenuItem>
                <MenuItem value="inactive">Inactive</MenuItem>
              </TextField>
            </Grid>
            <Grid size={12}>
              <TextField fullWidth type="url" label="Product Image URL" name="image" value={formData.image} onChange={handleChange} placeholder="https://example.com/fish.jpg" required />
            </Grid>
            <Grid size={12}>
              <TextField fullWidth multiline minRows={3} label="Description" name="description" value={formData.description} onChange={handleChange} placeholder="Enter product description" />
            </Grid>
          </Grid>

          <Box sx={{ display: "flex", gap: 1.5, mt: 2, flexWrap: "wrap" }}>
            <Button type="submit" variant="contained" disabled={loading || categories.length === 0}>
              {loading ? "Saving..." : editingId ? "Update Product" : "Create Product"}
            </Button>
            {editingId && <Button type="button" variant="outlined" onClick={resetForm}>Cancel Edit</Button>}
          </Box>
          {categories.length === 0 && (
            <Typography sx={{ mt: 1.5, color: "text.secondary", fontSize: 13 }}>
              Create an active category before adding products.
            </Typography>
          )}
        </Box>
      </Paper>

      <Paper component="section" elevation={0} sx={{ border: "1px solid", borderColor: "divider", borderRadius: 3, overflow: "hidden" }}>
        <Box sx={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 2, p: { xs: 2, md: 2.5 }, flexWrap: "wrap" }}>
          <Typography component="h2" sx={{ fontSize: 19, fontWeight: 900 }}>All Products ({products.length})</Typography>
          <TextField type="search" size="small" label="Search products" value={search} onChange={(e) => setSearch(e.target.value)} />
        </Box>
        {loading && products.length === 0 ? (
          <Typography align="center" sx={{ py: 5 }}>Loading products...</Typography>
        ) : filteredProducts.length === 0 ? (
          <Typography align="center" sx={{ py: 5, color: "text.secondary" }}>No products found.</Typography>
        ) : (
          <TableContainer sx={{ overflowX: "auto" }}>
            <Table sx={{ minWidth: 760 }}>
              <TableHead>
                <TableRow>{["Product", "Category", "Price", "Stock", "Status", "Actions"].map((heading) => <TableCell key={heading} sx={{ fontWeight: 800 }}>{heading}</TableCell>)}</TableRow>
              </TableHead>
              <TableBody>
                {filteredProducts.map((product) => (
                  <TableRow key={product._id} hover>
                    <TableCell>
                      <Box sx={{ display: "flex", alignItems: "center", gap: 1.5 }}>
                        <Box
                          component="img"
                          src={product.image}
                          alt={product.name}
                          onError={(e) => { e.currentTarget.src = "https://placehold.co/96x96?text=Seafood"; }}
                          sx={{ width: 48, height: 48, borderRadius: 1.5, objectFit: "cover", bgcolor: "action.hover" }}
                        />
                        <Typography sx={{ fontWeight: 800 }}>{product.name}</Typography>
                      </Box>
                    </TableCell>
                    <TableCell>{product.category?.name || "Unassigned"}</TableCell>
                    <TableCell>₹{Number(product.price).toFixed(2)}/{product.unit}</TableCell>
                    <TableCell>{product.stock}</TableCell>
                    <TableCell><Chip size="small" color={product.status === "active" ? "success" : "default"} label={product.status} /></TableCell>
                    <TableCell>
                      <Box sx={{ display: "flex", gap: 1 }}>
                        <Button size="small" onClick={() => handleEdit(product)}>Edit</Button>
                        <Button size="small" color="error" onClick={() => handleDelete(product._id)}>Delete</Button>
                      </Box>
                    </TableCell>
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

export default AdminProducts;
