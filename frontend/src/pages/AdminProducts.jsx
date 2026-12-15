
import { useEffect, useState } from "react";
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

      const [productResponse, categoryResponse] =
        await Promise.all([
          api.get("/products/admin/all"),
          api.get("/categories"),
        ]);

      const productData = productResponse.data.data;
      const categoryData = categoryResponse.data.data;

      setProducts(
        Array.isArray(productData)
          ? productData
          : productData?.products || []
      );

      setCategories(
        Array.isArray(categoryData)
          ? categoryData
          : categoryData?.categories || []
      );
    } catch (err) {
      setError(
        err.response?.data?.message ||
        "Unable to load products."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value,
    });
  };

  const resetForm = () => {
    setFormData(initialForm);
    setEditingId(null);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    setError("");
    setSuccess("");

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
      setError(
        err.response?.data?.message ||
        "Unable to save product."
      );
    } finally {
      setLoading(false);
    }
  };

  const handleEdit = (product) => {
    setEditingId(product._id);

    setFormData({
      name: product.name || "",
      description: product.description || "",
      category:
        product.category?._id ||
        product.category ||
        "",
      image: product.image || "",
      price: String(product.price ?? ""),
      unit: product.unit || "kg",
      stock: String(product.stock ?? ""),
      status: product.status || "active",
    });

    setError("");
    setSuccess("");

    window.scrollTo({
      top: 0,
      behavior: "smooth",
    });
  };

  const handleDelete = async (productId) => {
    const confirmed = window.confirm(
      "Are you sure you want to delete this product?"
    );

    if (!confirmed) return;

    try {
      setError("");
      setSuccess("");

      await api.delete(`/products/${productId}`);

      setSuccess("Product deleted or deactivated successfully.");
      await fetchData();
    } catch (err) {
      setError(
        err.response?.data?.message ||
        "Unable to delete product."
      );
    }
  };

  const filteredProducts = products.filter((product) =>
    product.name.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <main className="container admin-products-page">
      <div className="shop-heading">
        <span className="eyebrow">AQUAMART ADMIN</span>
        <h1>Product Management</h1>
        <p>Manage your seafood products and inventory.</p>
      </div>

      {error && (
        <div className="auth-error">{error}</div>
      )}

      {success && (
        <div className="admin-success">{success}</div>
      )}

      <section className="admin-product-form">
        <h2>
          {editingId ? "Edit Product" : "Add New Product"}
        </h2>

        <form onSubmit={handleSubmit}>
          <div className="admin-product-grid">
            <div className="form-group">
              <label>Product Name</label>
              <input
                name="name"
                value={formData.name}
                onChange={handleChange}
                placeholder="Example: Fresh Vanjaram"
                required
              />
            </div>

            <div className="form-group">
              <label>Category</label>
              <select
                name="category"
                value={formData.category}
                onChange={handleChange}
                required
              >
                <option value="">Select Category</option>
                {categories.map((category) => (
                  <option
                    key={category._id}
                    value={category._id}
                  >
                    {category.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="form-group">
              <label>Price (₹)</label>
              <input
                type="number"
                name="price"
                min="0"
                step="0.01"
                value={formData.price}
                onChange={handleChange}
                placeholder="850"
                required
              />
            </div>

            <div className="form-group">
              <label>Unit</label>
              <select
                name="unit"
                value={formData.unit}
                onChange={handleChange}
              >
                <option value="kg">Kilogram (kg)</option>
                <option value="gram">Gram</option>
                <option value="piece">Piece</option>
              </select>
            </div>

            <div className="form-group">
              <label>Stock Quantity</label>
              <input
                type="number"
                name="stock"
                min="0"
                step="1"
                value={formData.stock}
                onChange={handleChange}
                placeholder="25"
                required
              />
            </div>

            <div className="form-group">
              <label>Product Status</label>
              <select
                name="status"
                value={formData.status}
                onChange={handleChange}
              >
                <option value="active">Active</option>
                <option value="inactive">Inactive</option>
              </select>
            </div>

            <div className="form-group admin-full-width">
              <label>Product Image URL</label>
              <input
                type="url"
                name="image"
                value={formData.image}
                onChange={handleChange}
                placeholder="https://example.com/fish.jpg"
                required
              />
            </div>

            <div className="form-group admin-full-width">
              <label>Description</label>
              <textarea
                name="description"
                value={formData.description}
                onChange={handleChange}
                placeholder="Enter product description"
                rows={4}
              />
            </div>
          </div>

          <div className="admin-form-actions">
            <button
              type="submit"
              className="btn btn-primary"
              disabled={loading || categories.length === 0}
            >
              {loading
                ? "Saving..."
                : editingId
                ? "Update Product"
                : "Create Product"}
            </button>

            {editingId && (
              <button
                type="button"
                className="btn btn-secondary"
                onClick={resetForm}
              >
                Cancel Edit
              </button>
            )}
          </div>

          {categories.length === 0 && (
            <p className="checkout-note">
              Create an active category before adding products.
            </p>
          )}
        </form>
      </section>

      <section className="admin-product-list">
        <div className="admin-product-list-heading">
          <h2>All Products ({products.length})</h2>

          <input
            type="search"
            placeholder="Search products..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>

        {loading && products.length === 0 ? (
          <p>Loading products...</p>
        ) : filteredProducts.length === 0 ? (
          <p>No products found.</p>
        ) : (
          <div className="admin-product-table-wrapper">
            <table className="admin-product-table">
              <thead>
                <tr>
                  <th>Product</th>
                  <th>Category</th>
                  <th>Price</th>
                  <th>Stock</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>

              <tbody>
                {filteredProducts.map((product) => (
                  <tr key={product._id}>
                    <td>
                      <div className="admin-product-info">
                        <img
                          src={product.image}
                          alt={product.name}
                        />
                        <strong>{product.name}</strong>
                      </div>
                    </td>

                    <td>
                      {product.category?.name || "Unassigned"}
                    </td>

                    <td>
                      ₹{Number(product.price).toFixed(2)}
                      /{product.unit}
                    </td>

                    <td>{product.stock}</td>

                    <td>
                      <span
                        className={`admin-status ${product.status}`}
                      >
                        {product.status}
                      </span>
                    </td>

                    <td>
                      <div className="admin-actions">
                        <button
                          type="button"
                          onClick={() => handleEdit(product)}
                        >
                          Edit
                        </button>

                        <button
                          type="button"
                          className="delete-action"
                          onClick={() =>
                            handleDelete(product._id)
                          }
                        >
                          Delete
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </main>
  );
}

export default AdminProducts;
