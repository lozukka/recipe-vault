import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import App from "./App.jsx";
import { createBrowserRouter, RouterProvider } from "react-router";
import { ThemeProvider } from "styled-components";
import { theme } from "./styles/theme.js";
import { GlobalStyle } from "./styles/GlobalStyle.js";
import { RecipeListPage } from "./pages/RecipeListPage.jsx";
import { RecipeFormPage } from "./pages/RecipeFormPage.jsx";
import { RecipeDetailPage } from "./pages/RecipeDetailPage.jsx";
import { RecipeEditPage } from "./pages/RecipeEditPage.jsx";
import { RecipesProvider } from "./context/RecipesProvider.jsx";
import { BackupPage } from "./pages/BackupPage.jsx";

const router = createBrowserRouter([
  {
    path: "/",
    element: <App />,
    children: [
      { index: true, element: <RecipeListPage /> }, // homepage
      { path: "recipes/new", element: <RecipeFormPage /> }, // new recipe
      { path: "recipes/:id", element: <RecipeDetailPage /> }, //one recipe
      { path: "recipes/:id/edit", element: <RecipeEditPage /> }, // edit recipe
      { path: "backup", element: <BackupPage /> }, //backup page
    ],
  },
]);

createRoot(document.getElementById("root")).render(
  <StrictMode>
    <ThemeProvider theme={theme}>
      <GlobalStyle />
      <RecipesProvider>
        <RouterProvider router={router} />
      </RecipesProvider>
    </ThemeProvider>
  </StrictMode>,
);
