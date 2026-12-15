
import { useEffect, useState } from "react";
import api from "../services/api";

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
    <main className="admin-inventory">
      <div className="inventory-header">
        <div>
          <h1>Inventory Management</h1>
          <p>Monitor and update product stock.</p>
        </div>
      </div>

      <div className="inventory-stats">
        <article>
          <span>Total Products</span>
          <h2>{products.length}</h2>
        </article>

        <article>
          <span>Low Stock</span>
          <h2>{lowStock}</h2>
        </article>

        <article>
          <span>Out of Stock</span>
          <h2>{outOfStock}</h2>
        </article>
      </div>

      {error && <p className="admin-error">{error}</p>}
      {success && <p className="admin-success">{success}</p>}

      <div className="inventory-filters">
        <input
          type="search"
          placeholder="Search product..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />

        <select
          value={filter}
          onChange={(e) => setFilter(e.target.value)}
        >
          <option value="all">All Products</option>
          <option value="available">Available Stock</option>
          <option value="low">Low Stock</option>
          <option value="out">Out of Stock</option>
        </select>
      </div>

      {loading ? (
        <p>Loading inventory...</p>
      ) : (
        <div className="inventory-table-wrapper">
          <table className="inventory-table">
            <thead>
              <tr>
                <th>Product</th>
                <th>Category</th>
                <th>Current Stock</th>
                <th>Stock Status</th>
                <th>Update Stock</th>
              </tr>
            </thead>

            <tbody>
              {filteredProducts.map((product) => {
                const status =
                  product.stock === 0
                    ? "Out of Stock"
                    : product.stock <= 5
                    ? "Low Stock"
                    : "Available";

                return (
                  <tr key={product._id}>
                    <td>{product.name}</td>
                    <td>
                      {product.category?.name || "Uncategorized"}
                    </td>
                    <td>{product.stock} {product.unit}</td>
                    <td>
                      <span className={`stock-status ${
                        product.stock === 0
                          ? "stock-out"
                          : product.stock <= 5
                          ? "stock-low"
                          : "stock-available"
                      }`}>
                        {status}
                      </span>
                    </td>
                    <td>
                      <div className="stock-update">
                        <input
                          type="number"
                          min="0"
                          step="1"
                          value={stockValues[product._id] ?? ""}
                          onChange={(e) =>
                            setStockValues((prev) => ({
                              ...prev,
                              [product._id]: e.target.value,
                            }))
                          }
                        />

                        <button
                          onClick={() => updateStock(product._id)}
                        >
                          Save
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}

              {filteredProducts.length === 0 && (
                <tr>
                  <td colSpan="5">No products found.</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}
    </main>
  );
}

export default AdminInventory;
