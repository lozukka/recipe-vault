import { STORAGE_KEY, BACKUP_KEY, STORAGE_VERSION, UNITS } from "../constants";
import { editRecipe } from "./recipe";

export const createBackupFile = (recipes, date = new Date()) => ({
  filename: `reseptiholvi-${date.toISOString().slice(0, 10)}.json`,
  content: JSON.stringify({ version: STORAGE_VERSION, recipes }, null, 2),
});

// Returns null when the recipe is fine, otherwise the name of the first
// field that is wrong, for example "title" or "ingredients".
const isMissing = (value) => value === undefined || value === null;
const isText = (value) => typeof value === "string";
const isFilledText = (value) => isText(value) && value.trim() !== "";
const isDateText = (value) => isText(value) && !Number.isNaN(Date.parse(value));
const isObject = (value) =>
  typeof value === "object" && value !== null && !Array.isArray(value);

const isValidIngredient = (item) =>
  isObject(item) &&
  isFilledText(item.name) &&
  (isMissing(item.quantity) ||
    (Number.isFinite(item.quantity) && item.quantity >= 0)) &&
  (isMissing(item.unit) || UNITS.includes(item.unit));

const isValidModifiedIngredient = (item) =>
  isValidIngredient(item) && (isMissing(item.note) || isText(item.note));

// A list may be missing (it gets its default later), but if it is there,
// every item in it has to be valid.
const isValidList = (value, isValidItem) =>
  isMissing(value) || (Array.isArray(value) && value.every(isValidItem));

// The order of this list is the order the fields are checked in.
const checks = [
  { field: "id", isFine: (r) => isFilledText(r.id) },
  { field: "title", isFine: (r) => isFilledText(r.title) },
  { field: "createdAt", isFine: (r) => isDateText(r.createdAt) },
  {
    field: "lastCookedAt",
    isFine: (r) => isMissing(r.lastCookedAt) || isDateText(r.lastCookedAt),
  },
  {
    field: "mealsQty",
    isFine: (r) =>
      isMissing(r.mealsQty) ||
      (Number.isInteger(r.mealsQty) && r.mealsQty >= 1),
  },
  {
    field: "sourceName",
    isFine: (r) => isMissing(r.sourceName) || isText(r.sourceName),
  },
  {
    field: "sourceURL",
    isFine: (r) => isMissing(r.sourceURL) || isText(r.sourceURL),
  },
  { field: "tags", isFine: (r) => isValidList(r.tags, isText) },
  {
    field: "ingredients",
    isFine: (r) => isValidList(r.ingredients, isValidIngredient),
  },
  {
    field: "modifiedIngredients",
    isFine: (r) =>
      isValidList(r.modifiedIngredients, isValidModifiedIngredient),
  },
];

export const findRecipeProblem = (recipe) => {
  if (!isObject(recipe)) return "recipe";

  const failed = checks.find(({ isFine }) => !isFine(recipe));

  return failed ? failed.field : null;
};

// Returns { ok: true, recipes } or { ok: false, error: { code, index?, field? } }
// codes: "notJson", "notBackup", "wrongVersion", "invalidRecipe", "duplicateIds"
const fail = (error) => ({ ok: false, error });

const cleanRecipe = (recipe) =>
  editRecipe({ ...recipe, lastCookedAt: recipe.lastCookedAt ?? null }, recipe);

export const parseBackup = (text) => {
  if (typeof text !== "string") return fail({ code: "notJson" });

  let data;
  try {
    data = JSON.parse(text);
  } catch {
    return fail({ code: "notJson" });
  }

  if (!isObject(data) || !Array.isArray(data.recipes)) {
    return fail({ code: "notBackup" });
  }
  if (data.version !== STORAGE_VERSION) {
    return fail({ code: "wrongVersion" });
  }

  for (const [index, recipe] of data.recipes.entries()) {
    const field = findRecipeProblem(recipe);
    if (field) return fail({ code: "invalidRecipe", index, field });
  }

  const seen = new Set();
  for (const recipe of data.recipes) {
    if (seen.has(recipe.id))
      return fail({ code: "duplicateIds", id: recipe.id });
    seen.add(recipe.id);
  }

  return { ok: true, recipes: data.recipes.map(cleanRecipe) };
};

export const mergeRecipes = (existing, incoming) => {
  const existingIds = new Set(existing.map((recipe) => recipe.id));

  const newRecipes = incoming.filter((recipe) => !existingIds.has(recipe.id));

  return {
    recipes: [...existing, ...newRecipes],
    added: newRecipes.length,
    skipped: incoming.length - newRecipes.length,
  };
};
