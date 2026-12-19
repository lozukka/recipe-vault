import { useEffect, useReducer } from "react";
import { RecipesContext } from "./RecipesContext";
import { recipesReducer } from "./recipesReducer";
import { loadRecipes, saveRecipes } from "../utils/storage";
import { createRecipe } from "../utils/recipe";
import { mergeRecipes } from "../utils/backup";

export function RecipesProvider({ children }) {
  const [recipes, dispatch] = useReducer(
    recipesReducer,
    undefined,
    loadRecipes,
  );

  useEffect(() => {
    saveRecipes(recipes);
  }, [recipes]);

  const addRecipe = (fields) => {
    const recipe = createRecipe(fields);
    dispatch({
      type: "added",
      recipe,
    });
    return recipe;
  };

  const updateRecipe = (recipe) => {
    dispatch({
      type: "updated",
      recipe,
    });
  };

  const deleteRecipe = (id) => {
    dispatch({
      type: "deleted",
      id,
    });
  };

  const importRecipes = (incoming) => {
    const added = mergeRecipes(recipes, incoming).added;
    const skipped = mergeRecipes(recipes, incoming).skipped;
    dispatch({
      type: "imported",
      recipes: incoming,
    });
    return { added, skipped };
  };

  const value = {
    recipes,
    addRecipe,
    updateRecipe,
    deleteRecipe,
    importRecipes,
  };

  return (
    <RecipesContext.Provider value={value}>{children}</RecipesContext.Provider>
  );
}
