
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from "react";

import api from "../services/api";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  // Get logged-in user from backend
  const fetchUser = useCallback(async () => {
    try {
      const response = await api.get("/auth/me");

      const userData = response.data?.data?.user ||
        response.data?.data;

      setUser(userData || null);
    } catch {
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, []);

  // Restore login session when page refreshes
  useEffect(() => {
    fetchUser();
  }, [fetchUser]);

  // Login
  const login = async (email, password) => {
    try {
      const response = await api.post("/auth/login", {
        email,
        password,
      });

      const userData = response.data?.data?.user ||
        response.data?.data;

      if (!userData) {
        throw new Error("Invalid login response from server.");
      }

      setUser(userData);

      return userData;
    } catch (error) {
      throw new Error(
        error.response?.data?.message ||
        error.message ||
        "Login failed.",
        { cause: error }
      );
    }
  };

  // Register
  const register = async (formData) => {
    try {
      const response = await api.post("/auth/register", formData);

      const userData = response.data?.data?.user ||
        response.data?.data;

      if (!userData) {
        throw new Error("Invalid registration response from server.");
      }

      setUser(userData);

      return userData;
    } catch (error) {
      throw new Error(
        error.response?.data?.message ||
        error.message ||
        "Registration failed.",
        { cause: error }
      );
    }
  };

  // Logout
  const logout = async () => {
    try {
      await api.post("/auth/logout");
    } finally {
      setUser(null);
    }
  };

  // Update user in context after profile changes
  const updateUser = (updatedUser) => {
    setUser((currentUser) => ({
      ...currentUser,
      ...updatedUser,
    }));
  };

  const value = {
    user,
    loading,
    login,
    register,
    logout,
    updateUser,
    refreshUser: fetchUser,
    isAuthenticated: Boolean(user),
    isAdmin: user?.role === "admin",
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
}

// Custom hook
export function useAuth() {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error(
      "useAuth must be used inside AuthProvider"
    );
  }

  return context;
}
