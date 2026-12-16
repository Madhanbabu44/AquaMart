import { useEffect, useState } from "react";
import {
  Alert,
  Box,
  Button,
  Chip,
  Container,
  Grid,
  Paper,
  TextField,
  Typography,
} from "@mui/material";
import api from "../services/api";

const initialForm = { name: "", description: "", image: "" };

function AdminCategories() {
  const [categories, setCategories] = useState([]);
  const [formData, setFormData] = useState(initialForm);
  const [editingId, setEditingId] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const fetchCategories = async () => {
    try {
      setLoading(true);
      const response = await api.get("/categories?all=true");
      const data = response.data.data;
      setCategories(Array.isArray(data) ? data : data.categories || []);
    } catch (err) {
      setError(err.response?.data?.message || "Failed to load categories.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCategories();
  }, []);

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setSuccess("");

    try {
      if (editingId) {
        await api.put(`/categories/${editingId}`, formData);
        setSuccess("Category updated successfully.");
      } else {
        await api.post("/categories", formData);
        setSuccess("Category created successfully.");
      }

      setFormData(initialForm);
      setEditingId(null);
      await fetchCategories();
    } catch (err) {
      setError(err.response?.data?.message || "Unable to save category.");
    }
  };

  const handleEdit = (category) => {
    setEditingId(category._id);
    setFormData({
      name: category.name || "",
      description: category.description || "",
      image: category.image || "",
    });
    setError("");
    setSuccess("");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleDelete = async (id) => {
    if (!window.confirm("Are you sure you want to delete this category?")) return;
    setError("");
    setSuccess("");

    try {
      await api.delete(`/categories/${id}`);
      setSuccess("Category deleted successfully.");
      await fetchCategories();
    } catch (err) {
      setError(err.response?.data?.message || "Unable to delete category.");
    }
  };

  const cancelEdit = () => {
    setEditingId(null);
    setFormData(initialForm);
    setError("");
    setSuccess("");
  };

  return (
    <Container maxWidth="xl" sx={{ py: 4 }}>
      <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 2, mb: 3, flexWrap: "wrap" }}>
        <Box>
          <Typography component="h1" sx={{ fontSize: { xs: 26, md: 32 }, fontWeight: 900 }}>Category Management</Typography>
          <Typography sx={{ mt: 0.5, color: "text.secondary" }}>Create and manage your seafood categories.</Typography>
        </Box>
        <Chip color="primary" label={`${categories.length} Categories`} />
      </Box>

      {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}
      {success && <Alert severity="success" sx={{ mb: 2 }}>{success}</Alert>}

      <Paper component="form" onSubmit={handleSubmit} elevation={0} sx={{ p: { xs: 2, md: 3 }, mb: 3, border: "1px solid", borderColor: "divider", borderRadius: 3 }}>
        <Typography component="h2" sx={{ mb: 2, fontSize: 19, fontWeight: 900 }}>
          {editingId ? "Edit Category" : "Add New Category"}
        </Typography>
        <Grid container spacing={2}>
          <Grid size={{ xs: 12, md: 6 }}>
            <TextField fullWidth label="Category Name" name="name" value={formData.name} onChange={handleChange} placeholder="e.g. Sea Fish" required />
          </Grid>
          <Grid size={{ xs: 12, md: 6 }}>
            <TextField fullWidth label="Image URL" name="image" type="url" value={formData.image} onChange={handleChange} placeholder="https://example.com/image.jpg" />
          </Grid>
          <Grid size={12}>
            <TextField fullWidth multiline minRows={3} label="Description" name="description" value={formData.description} onChange={handleChange} placeholder="Enter category description" />
          </Grid>
        </Grid>
        <Box sx={{ display: "flex", gap: 1.5, mt: 2, flexWrap: "wrap" }}>
          <Button type="submit" variant="contained" disabled={loading}>
            {editingId ? "Update Category" : "Create Category"}
          </Button>
          {editingId && <Button type="button" variant="outlined" onClick={cancelEdit}>Cancel</Button>}
        </Box>
      </Paper>

      <Typography component="h2" sx={{ mb: 2, fontSize: 20, fontWeight: 900 }}>All Categories</Typography>
      {loading ? (
        <Typography align="center" sx={{ py: 5 }}>Loading categories...</Typography>
      ) : categories.length === 0 ? (
        <Paper elevation={0} sx={{ p: 5, textAlign: "center", border: "1px solid", borderColor: "divider", borderRadius: 3 }}>
          <Typography color="text.secondary">No categories found.</Typography>
        </Paper>
      ) : (
        <Grid container spacing={2}>
          {categories.map((category) => (
            <Grid size={{ xs: 12, sm: 6, lg: 4 }} key={category._id}>
              <Paper component="article" elevation={0} sx={{ height: "100%", overflow: "hidden", border: "1px solid", borderColor: "divider", borderRadius: 3 }}>
                {category.image && (
                  <Box component="img" src={category.image} alt={category.name} sx={{ display: "block", width: "100%", height: 190, objectFit: "cover", bgcolor: "action.hover" }} />
                )}
                <Box sx={{ p: 2.5 }}>
                  <Box sx={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 1 }}>
                    <Typography component="h3" sx={{ fontWeight: 900 }}>{category.name}</Typography>
                    <Chip size="small" color={category.isActive ? "success" : "default"} label={category.isActive ? "Active" : "Inactive"} />
                  </Box>
                  <Typography sx={{ mt: 1, minHeight: 40, color: "text.secondary", fontSize: 14 }}>
                    {category.description || "No description"}
                  </Typography>
                  <Box sx={{ display: "flex", gap: 1, mt: 2 }}>
                    <Button size="small" onClick={() => handleEdit(category)}>Edit</Button>
                    <Button size="small" color="error" onClick={() => handleDelete(category._id)}>Delete</Button>
                  </Box>
                </Box>
              </Paper>
            </Grid>
          ))}
        </Grid>
      )}
    </Container>
  );
}

export default AdminCategories;
