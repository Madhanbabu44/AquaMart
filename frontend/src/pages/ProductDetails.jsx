
import { useEffect, useState } from "react";
import {
  Link,
  useNavigate,
  useParams,
} from "react-router-dom";

import api from "../services/api";
import { useCart } from "../context/CartContext";
import { useAuth } from "../context/AuthContext";

function ProductDetails() {
  const { id } = useParams();
  const navigate = useNavigate();

  const { addToCart } = useCart();
  const { user } = useAuth();

  const [product, setProduct] = useState(null);
  const [quantity, setQuantity] = useState(1);
  const [loading, setLoading] = useState(true);
  const [adding, setAdding] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  // Fetch product details
  useEffect(() => {
    const fetchProduct = async () => {
      try {
        setLoading(true);
        setError("");

        const response = await api.get(`/products/${id}`);
        setProduct(response.data.data);
        setQuantity(1);
      } catch (err) {
        setError(
          err.response?.data?.message || "Product not found."
        );
      } finally {
        setLoading(false);
      }
    };

    fetchProduct();
  }, [id]);

  // Stock status
  const isOutOfStock = Number(product?.stock ?? 0) <= 0;

  const isLowStock =
    Number(product?.stock ?? 0) > 0 &&
    Number(product?.stock ?? 0) <= 5;

  // Add product to cart
  const handleAddToCart = async () => {
    if (!user) {
      navigate("/login", {
        state: { from: `/products/${id}` },
      });
      return;
    }

    if (isOutOfStock) {
      setError("This product is currently out of stock.");
      return;
    }

    if (quantity > product.stock) {
      setError("Requested quantity is not available.");
      return;
    }

    try {
      setAdding(true);
      setError("");
      setMessage("");

      await addToCart(product._id, quantity);

      setMessage("Product added to your cart!");
    } catch (err) {
      setError(
        err.response?.data?.message || "Unable to add product."
      );
    } finally {
      setAdding(false);
    }
  };

  // Loading
  if (loading) {
    return <p className="message">Loading product...</p>;
  }

  // Product not found
  if (error && !product) {
    return <p className="error-message">{error}</p>;
  }

  if (!product) return null;

  return (
    <main className="container details-page">
      <Link to="/shop" className="back-link">
        ← Back to Shop
      </Link>

      <div className="details-grid">
        {/* Product Image */}
        <div className="details-image">
          <img
            src={product.image}
            alt={product.name}
            onError={(e) => {
              e.currentTarget.src =
                "https://placehold.co/700x600?text=Fresh+Seafood";
            }}
          />
        </div>

        {/* Product Information */}
        <div className="details-info">
          <span className="eyebrow">
            {product.category?.name || "Seafood"}
          </span>

          <h1>{product.name}</h1>

          <h2>
            ₹{Number(product.price).toFixed(2)}
            <small> / {product.unit}</small>
          </h2>

          <p>{product.description}</p>

          {/* Stock Availability */}
          <div className="details-stock">
            {isOutOfStock ? (
              <span className="stock-out">
                Out of Stock
              </span>
            ) : isLowStock ? (
              <span className="stock-low">
                Only {product.stock} {product.unit} left in stock!
              </span>
            ) : (
              <span className="stock-available">
                In Stock - {product.stock} {product.unit} available
              </span>
            )}
          </div>

          {/* Quantity Selector */}
          {!isOutOfStock && (
            <div className="quantity-control">
              <button
                type="button"
                onClick={() =>
                  setQuantity((q) => Math.max(1, q - 1))
                }
                disabled={quantity <= 1}
              >
                −
              </button>

              <span>{quantity}</span>

              <button
                type="button"
                onClick={() =>
                  setQuantity((q) =>
                    Math.min(product.stock, q + 1)
                  )
                }
                disabled={quantity >= product.stock}
              >
                +
              </button>
            </div>
          )}

          {/* Error and Success Messages */}
          {error && (
            <p className="auth-error">{error}</p>
          )}

          {message && (
            <p className="success-message">{message}</p>
          )}

          {/* Add to Cart */}
          <button
            type="button"
            className="add-to-cart-btn"
            onClick={handleAddToCart}
            disabled={isOutOfStock || adding}
          >
            {isOutOfStock
              ? "Out of Stock"
              : adding
              ? "Adding..."
              : "Add to Cart"}
          </button>

          <Link to="/cart" className="view-cart-link">
            View Cart →
          </Link>
        </div>
      </div>
    </main>
  );
}

export default ProductDetails;
