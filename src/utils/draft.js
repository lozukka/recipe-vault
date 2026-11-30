import { createID } from "./recipe";
import { formatQuantity } from "./format";

export const createEmptyRow = (withNote = false) => {
  if (withNote === false) {
    return {
      rowId: createID(),
      quantity: "",
      unit: "",
      name: "",
    };
  } else {
    return { rowId: createID(), quantity: "", unit: "", name: "", note: "" };
  }
};

export const createEmptyDraft = () => {
  return {
    title: "",
    sourceName: "",
    sourceURL: "",
    mealsQty: "",
    tags: "",
    ingredients: [createEmptyRow()],
    modifiedIngredients: [],
  };
};

const toRow = (ingredient) => {
  return {
    rowId: createID(),
    quantity: formatQuantity(ingredient.quantity),
    unit: ingredient.unit ?? "",
    name: ingredient.name,
  };
};
const toModifiedRow = (ingredient) => ({
  ...toRow(ingredient),
  note: ingredient.note ?? "",
});

export const recipeToDraft = (recipe) => {
  return {
    title: recipe.title,
    sourceName: recipe.sourceName ?? "",
    sourceURL: recipe.sourceURL ?? "",
    mealsQty: String(recipe.mealsQty ?? ""),
    tags: recipe.tags.join(", "),
    ingredients: recipe.ingredients.map(toRow),
    modifiedIngredients: recipe.modifiedIngredients.map(toModifiedRow),
  };
};
