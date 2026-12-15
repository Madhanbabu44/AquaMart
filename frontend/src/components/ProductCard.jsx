
import { Link, useNavigate } from "react-router-dom";

import { useWishlist } from "../context/WishlistContext";
import { useAuth } from "../context/AuthContext";

function ProductCard({ product }) {
  const navigate = useNavigate();

  const { user } = useAuth();

  const {
    isInWishlist,
    toggleWishlist,
  } = useWishlist();

  const stock = Number(product.stock || 0);

  const isOutOfStock = stock <= 0;
  const isLowStock = stock > 0 && stock <= 5;
  const isFavourite = isInWishlist(product._id);

  const handleWishlist = async () => {
    if (!user) {
      navigate("/login", {
        state: { from: "/shop" },
      });
      return;
    }

    try {
      await toggleWishlist(product._id);
    } catch (error) {
      alert(
        error.response?.data?.message ||
        "Unable to update wishlist."
      );
    }
  };

  return (
    <div className="product-card">
      <div className="product-card-image">
        <Link to={`/products/${product._id}`}>
          <img
            src={product.image}
            alt={product.name}
            onError={(e) => {
              e.currentTarget.src =
                "https://placehold.co/400x300?text=Fresh+Seafood";
            }}
          />
        </Link>

        <button
          type="button"
          className={`wishlist-heart ${
            isFavourite ? "active" : ""
          }`}
          onClick={handleWishlist}
          aria-label={
            isFavourite
              ? "Remove from wishlist"
              : "Add to wishlist"
          }
        >
          {isFavourite ? "♥" : "♡"}
        </button>

        {isOutOfStock && (
          <span className="product-out-badge">
            Out of Stock
          </span>
        )}
      </div>

      <div className="product-card-content">
        <span className="product-category">
          {product.category?.name || "Seafood"}
        </span>

        <Link
          to={`/products/${product._id}`}
          className="product-title-link"
        >
          <h3>{product.name}</h3>
        </Link>

        <h4>
          ₹{Number(product.price).toFixed(2)}
          <small> / {product.unit}</small>
        </h4>

        <div className="product-stock">
          {isOutOfStock ? (
            <span className="stock-out">
              Out of Stock
            </span>
          ) : isLowStock ? (
            <span className="stock-low">
              Only {stock} left
            </span>
          ) : (
            <span className="stock-available">
              In Stock
            </span>
          )}
        </div>

        <Link
          to={`/products/${product._id}`}
          className={`product-card-button ${
            isOutOfStock ? "disabled-product-link" : ""
          }`}
          aria-disabled={isOutOfStock}
          onClick={(e) => {
            if (isOutOfStock) {
              e.preventDefault();
            }
          }}
        >
          {isOutOfStock
            ? "Currently Unavailable"
            : "View Product"}
        </Link>
      </div>
    </div>
  );
}

export default ProductCard;
