
import React from "react";
import ReactDOM from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import { CssBaseline, ThemeProvider, createTheme } from "@mui/material";
import "./styles/theme.css";

import App from "./App";

import { AuthProvider } from "./context/AuthContext";
import { CartProvider } from "./context/CartContext";
import { WishlistProvider } from "./context/WishlistContext";
import { NotificationProvider } from "./context/NotificationContext";

const theme = createTheme({
  palette: {
    primary: {
      main: "#0284c7",
      light: "#38bdf8",
      dark: "#0b192c",
      contrastText: "#ffffff",
    },
    secondary: {
      main: "#fb923c",
      light: "#fdba74",
      dark: "#ea580c",
      contrastText: "#1e0d00",
    },
    background: {
      default: "#eef5fa",
      paper: "#ffffff",
    },
    text: {
      primary: "#0f172a",
      secondary: "#475569",
    },
    divider: "#e2e8f0",
  },
  shape: {
    borderRadius: 14,
  },
  typography: {
    fontFamily: '"Plus Jakarta Sans", system-ui, -apple-system, sans-serif',
    h1: { fontFamily: '"Outfit", "Plus Jakarta Sans", sans-serif', letterSpacing: "-0.025em" },
    h2: { fontFamily: '"Outfit", "Plus Jakarta Sans", sans-serif', letterSpacing: "-0.02em" },
    h3: { fontFamily: '"Outfit", "Plus Jakarta Sans", sans-serif', letterSpacing: "-0.015em" },
    h4: { fontFamily: '"Outfit", "Plus Jakarta Sans", sans-serif', letterSpacing: "-0.01em" },
    h5: { fontFamily: '"Outfit", "Plus Jakarta Sans", sans-serif' },
    h6: { fontFamily: '"Outfit", "Plus Jakarta Sans", sans-serif' },
  },
  components: {
    MuiButton: {
      styleOverrides: {
        root: {
          borderRadius: 12,
          textTransform: "none",
          fontWeight: 700,
          transition: "all 0.22s cubic-bezier(0.16, 1, 0.3, 1)",
          "&:hover": {
            transform: "translateY(-1.5px)",
          },
          "&:active": {
            transform: "translateY(0) scale(0.98)",
          },
        },
        containedPrimary: {
          background: "linear-gradient(135deg, #0284c7 0%, #0369a1 100%)",
          boxShadow: "0 6px 16px -4px rgba(2, 132, 199, 0.38)",
          "&:hover": {
            background: "linear-gradient(135deg, #0ea5e9 0%, #0284c7 100%)",
            boxShadow: "0 10px 22px -4px rgba(2, 132, 199, 0.48)",
          },
        },
      },
    },
    MuiCard: {
      styleOverrides: {
        root: {
          borderRadius: 18,
          transition: "transform 0.28s cubic-bezier(0.16, 1, 0.3, 1), box-shadow 0.28s ease",
        },
      },
    },
    MuiPaper: {
      styleOverrides: {
        root: {
          backgroundImage: "none",
        },
      },
    },
    MuiTableRow: {
      styleOverrides: {
        root: {
          transition: "background-color 0.18s ease",
          "&.MuiTableRow-hover:hover": {
            backgroundColor: "rgba(2, 132, 199, 0.04)",
          },
        },
      },
    },
    MuiChip: {
      styleOverrides: {
        root: {
          fontWeight: 700,
          borderRadius: 8,
        },
      },
    },
    MuiTextField: {
      defaultProps: {
        size: "small",
      },
    },
  },
});

ReactDOM.createRoot(
  document.getElementById("root")
).render(
  <React.StrictMode>
    <ThemeProvider theme={theme}>
      <CssBaseline />
      <BrowserRouter>
        <AuthProvider>
          <NotificationProvider>
            <CartProvider>
              <WishlistProvider>
                <App />
              </WishlistProvider>
            </CartProvider>
          </NotificationProvider>
        </AuthProvider>
      </BrowserRouter>
    </ThemeProvider>
  </React.StrictMode>
);
