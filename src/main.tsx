// src/main.tsx

import { StrictMode } from "react";
import { createRoot } from "react-dom/client";

import "./index.css";

import App from "./App";
import { AuthProvider } from "./features/auth/AuthProvider";

const rootElement =
  document.getElementById("root");

if (!rootElement) {
  throw new Error(
    'Could not find an element with id="root"'
  );
}

createRoot(rootElement).render(
  <StrictMode>
    <AuthProvider>
      <App />
    </AuthProvider>
  </StrictMode>
);