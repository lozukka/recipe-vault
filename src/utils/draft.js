import { createID } from "./recipe";
import { formatQuantity } from "./format";
import parseQuantity from "./parseQuantity";
import { normalizeTags } from "./tags";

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

export const addRow = (rows, withNote = false) => [
  ...rows,
  createEmptyRow(withNote),
];

export const removeRow = (rows, rowId) => {
  return rows.filter((item) => item.rowId !== rowId);
};

export const updateRow = (rows, rowId, field, value) =>
  rows.map((row) => (row.rowId === rowId ? { ...row, [field]: value } : row));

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

export const isBlank = (text) => text.trim() === "";

export const isRowEmpty = (row) =>
  [row.quantity, row.unit, row.name, row.note ?? ""].every(isBlank);

const toNullIfBlank = (text) => text.trim() || null;

const rowToFields = (row) => {
  return {
    quantity: parseQuantity(row.quantity),
    unit: toNullIfBlank(row.unit),
    name: row.name.trim(),
  };
};

const modifiedRowToFields = (row) => ({
  ...rowToFields(row),
  note: toNullIfBlank(row.note),
});

const toFields = (rows, convert) =>
  rows.filter((row) => !isRowEmpty(row)).map(convert);

export const draftToFields = (draft) => {
  // Assumes the draft has already passed validateDraft.
  return {
    title: draft.title.trim(),
    sourceName: toNullIfBlank(draft.sourceName),
    sourceURL: toNullIfBlank(draft.sourceURL),
    mealsQty: isBlank(draft.mealsQty) ? null : Number(draft.mealsQty),
    tags: normalizeTags(draft.tags),
    ingredients: toFields(draft.ingredients, rowToFields),
    modifiedIngredients: toFields(
      draft.modifiedIngredients,
      modifiedRowToFields,
    ),
  };
};
