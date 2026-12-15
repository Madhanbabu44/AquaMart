
import { useEffect, useState } from "react";
import api from "../services/api";

const initialForm = {
  name: "",
  description: "",
  image: "",
};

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
      setCategories(
        Array.isArray(data) ? data : data.categories || []
      );
    } catch (err) {
      setError(
        err.response?.data?.message || "Failed to load categories."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCategories();
  }, []);

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value,
    });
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
      setError(
        err.response?.data?.message || "Unable to save category."
      );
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
    if (!window.confirm("Are you sure you want to delete this category?")) {
      return;
    }

    setError("");
    setSuccess("");

    try {
      await api.delete(`/categories/${id}`);
      setSuccess("Category deleted successfully.");
      await fetchCategories();
    } catch (err) {
      setError(
        err.response?.data?.message || "Unable to delete category."
      );
    }
  };

  const cancelEdit = () => {
    setEditingId(null);
    setFormData(initialForm);
    setError("");
    setSuccess("");
  };

  return (
    <main className="admin-categories-page">
      <div className="admin-categories-header">
        <div>
          <h1>Category Management</h1>
          <p>Create and manage your seafood categories.</p>
        </div>
        <span>{categories.length} Categories</span>
      </div>

      <form className="admin-category-form" onSubmit={handleSubmit}>
        <h2>{editingId ? "Edit Category" : "Add New Category"}</h2>

        {error && <p className="admin-error">{error}</p>}
        {success && <p className="admin-success">{success}</p>}

        <div className="admin-category-fields">
          <label>
            Category Name *
            <input
              name="name"
              value={formData.name}
              onChange={handleChange}
              placeholder="e.g. Sea Fish"
              required
            />
          </label>

          <label>
            Image URL
            <input
              name="image"
              type="url"
              value={formData.image}
              onChange={handleChange}
              placeholder="https://example.com/image.jpg"
            />
          </label>

          <label className="admin-category-description">
            Description
            <textarea
              name="description"
              value={formData.description}
              onChange={handleChange}
              placeholder="Enter category description"
              rows="3"
            />
          </label>
        </div>

        <div className="admin-category-actions">
          <button type="submit" disabled={loading}>
            {editingId ? "Update Category" : "Create Category"}
          </button>

          {editingId && (
            <button type="button" onClick={cancelEdit}>
              Cancel
            </button>
          )}
        </div>
      </form>

      <section className="admin-category-list">
        <h2>All Categories</h2>

        {loading ? (
          <p>Loading categories...</p>
        ) : categories.length === 0 ? (
          <p>No categories found.</p>
        ) : (
          <div className="admin-category-grid">
            {categories.map((category) => (
              <article className="admin-category-card" key={category._id}>
                {category.image && (
                  <img src={category.image} alt={category.name} />
                )}

                <div className="admin-category-card-content">
                  <h3>{category.name}</h3>
                  <p>{category.description || "No description"}</p>
                  <small>
                    Status: {category.isActive ? "Active" : "Inactive"}
                  </small>

                  <div className="admin-category-card-actions">
                    <button onClick={() => handleEdit(category)}>
                      Edit
                    </button>
                    <button onClick={() => handleDelete(category._id)}>
                      Delete
                    </button>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>
    </main>
  );
}

export default AdminCategories;
