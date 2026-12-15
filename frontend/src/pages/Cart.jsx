import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";

import { useCart } from "../context/CartContext";

function Cart() {
  const {
    cart,
    loading,
    cartTotal,
    updateQuantity,
    removeItem,
  } = useCart();

  const navigate = useNavigate();

  const [error, setError] = useState("");
  const [busyItem, setBusyItem] = useState("");

  const handleQuantity = async (productId, quantity) => {
    try {
      setError("");
      setBusyItem(productId);

      await updateQuantity(productId, quantity);
    } catch (err) {
      setError(
        err.response?.data?.message || "Unable to update quantity."
      );
    } finally {
      setBusyItem("");
    }
  };

  const handleRemove = async (productId) => {
    try {
      setError("");
      setBusyItem(productId);

      await removeItem(productId);
    } catch (err) {
      setError(
        err.response?.data?.message || "Unable to remove product."
      );
    } finally {
      setBusyItem("");
    }
  };

  if (loading) {
    return <p className="message">Loading your cart...</p>;
  }

  return (
    <main className="container cart-page">
      <div className="shop-heading">
        <span className="eyebrow">YOUR SHOPPING BAG</span>
        <h1>Shopping Cart</h1>
        <p>Review your selected seafood products.</p>
      </div>

      {error && <p className="auth-error">{error}</p>}

      {cart.items.length === 0 ? (
        <div className="empty-state">
          <h2>Your cart is empty</h2>
          <p>Explore our fresh seafood collection.</p>

          <Link to="/shop" className="btn btn-primary">
            Start Shopping
          </Link>
        </div>
      ) : (
        <div className="cart-layout">
          <div className="cart-items">
            {cart.items.map((item) => {
              const product = item.product;

              if (!product) return null;

              return (
                <div
                  className="cart-item"
                  key={product._id}
                >
                  <img
                    src={product.image}
                    alt={product.name}
                    onError={(e) => {
                      e.currentTarget.src =
                        "https://placehold.co/200x200?text=Seafood";
                    }}
                  />

                  <div className="cart-item-info">
                    <h3>{product.name}</h3>

                    <p>
                      ₹{Number(product.price).toFixed(2)}
                      {" / "}
                      {product.unit}
                    </p>

                    <div className="quantity-control">
                      <button
                        disabled={
                          item.quantity <= 1 ||
                          busyItem === product._id
                        }
                        onClick={() =>
                          handleQuantity(
                            product._id,
                            item.quantity - 1
                          )
                        }
                      >
                        −
                      </button>

                      <span>{item.quantity}</span>

                      <button
                        disabled={
                          item.quantity >= product.stock ||
                          busyItem === product._id
                        }
                        onClick={() =>
                          handleQuantity(
                            product._id,
                            item.quantity + 1
                          )
                        }
                      >
                        +
                      </button>
                    </div>

                    <button
                      className="remove-button"
                      disabled={busyItem === product._id}
                      onClick={() => handleRemove(product._id)}
                    >
                      Remove
                    </button>
                  </div>

                  <strong className="cart-item-subtotal">
                    ₹
                    {(
                      Number(product.price) * item.quantity
                    ).toFixed(2)}
                  </strong>
                </div>
              );
            })}
          </div>

          <aside className="cart-summary">
            <h2>Order Summary</h2>

            <div className="summary-row">
              <span>Subtotal</span>
              <strong>₹{cartTotal.toFixed(2)}</strong>
            </div>

            <div className="summary-row">
              <span>Delivery</span>
              <strong>Calculated at checkout</strong>
            </div>

            <div className="summary-total">
              <span>Estimated Total</span>
              <strong>₹{cartTotal.toFixed(2)}</strong>
            </div>

            <button
              className="btn btn-primary checkout-button"
              onClick={() => navigate("/checkout")}
            >
              Proceed to Checkout →
            </button>

            <Link to="/shop" className="continue-shopping">
              Continue Shopping
            </Link>
          </aside>
        </div>
      )}
    </main>
  );
}

export default Cart;