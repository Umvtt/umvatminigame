import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { createBrowserRouter, RouterProvider } from "react-router-dom";
import App from "./App";
import Home from "./pages/Home";
import NotFound from "./pages/NotFound";
import Play from "./pages/Play";
import "./styles.css";

// Browsers without View Transitions get a simple CSS fade instead.
document.documentElement.classList.add("first-visit");
window.setTimeout(() => document.documentElement.classList.remove("first-visit"), 2500);
if (typeof (document as { startViewTransition?: unknown }).startViewTransition !== "function") document.documentElement.classList.add("no-vt");

const router = createBrowserRouter(
  [
    {
      element: <App />,
      children: [
        { index: true, element: <Home /> },
        { path: "play/:slug", element: <Play /> },
        { path: "*", element: <NotFound /> },
      ],
    },
  ],
  { basename: import.meta.env.BASE_URL },
);

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <RouterProvider router={router} />
  </StrictMode>,
);
