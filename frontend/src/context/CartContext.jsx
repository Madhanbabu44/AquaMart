import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from "react";

import api from "../services/api";
import { useAuth } from "./AuthContext";

const CartContext = createContext(null);

export function CartProvider({ children }) {
  const { user } = useAuth();

  const [cart, setCart] = useState({ items: [] });
  const [loading, setLoading] = useState(false);

  const userId = user?.id || user?._id;

  const refreshCart = useCallback(async () => {
    if (!userId) {
      setCart({ items: [] });
      return;
    }

    try {
      setLoading(true);

      const response = await api.get("/cart");

      setCart(
        response.data?.data?.cart || { items: [] }
      );
    } catch (error) {
      console.error("Cart loading failed:", error);
      setCart({ items: [] });
    } finally {
      setLoading(false);
    }
  }, [userId]);

  useEffect(() => {
    refreshCart();
  }, [refreshCart]);

  const addToCart = async (productId, quantity = 1) => {
    const response = await api.post("/cart/items", {
      productId,
      quantity,
    });

    setCart(response.data.data.cart);

    return response.data;
  };

  const updateQuantity = async (productId, quantity) => {
    const response = await api.patch(
      `/cart/items/${productId}`,
      { quantity }
    );

    setCart(response.data.data.cart);

    return response.data;
  };

  const removeItem = async (productId) => {
    const response = await api.delete(
      `/cart/items/${productId}`
    );

    setCart(response.data.data.cart);

    return response.data;
  };

  const clearCart = async () => {
    await api.delete("/cart");
    setCart({ items: [] });
  };

  const items = cart?.items || [];

  const cartCount = items.reduce(
    (total, item) => total + item.quantity,
    0
  );

  const cartTotal = items.reduce(
    (total, item) => {
      const price = Number(item.product?.price || 0);
      return total + price * item.quantity;
    },
    0
  );

  const value = {
    cart,
    loading,
    cartCount,
    cartTotal,
    refreshCart,
    addToCart,
    updateQuantity,
    removeItem,
    clearCart,
  };

  return (
    <CartContext.Provider value={value}>
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const context = useContext(CartContext);

  if (!context) {
    throw new Error(
      "useCart must be used inside CartProvider"
    );
  }

  return context;
}