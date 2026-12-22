import React from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter } from "react-router-dom";

import App from "./src/App";
import "./src/api/axios";
// الـ CSS بيتحمّل من StyleScope (Main.css / admin.css) حسب الصفحة، فمش بنستورده هنا.

const rootElement = document.getElementById("root");

if (!rootElement) {
    throw new Error("Root element not found");
}

createRoot(rootElement).render(
    <React.StrictMode>
        <BrowserRouter>
            <App />
        </BrowserRouter>
    </React.StrictMode>,
);
