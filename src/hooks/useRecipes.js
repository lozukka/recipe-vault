import { useContext } from "react";
import { RecipesContext } from "../context/RecipesContext";

export function useRecipes() {
  const context = useContext(RecipesContext);

  if (context === null) {
    throw new Error("useRecipes must be used inside a <RecipesProvider>");
  }

  return context;
}
