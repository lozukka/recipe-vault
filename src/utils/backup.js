import { STORAGE_KEY, BACKUP_KEY, STORAGE_VERSION } from "../constants";

export const createBackupFile = (recipes, date = new Date()) => ({
  filename: `reseptiholvi-${date.toISOString().slice(0, 10)}.json`,
  content: JSON.stringify({ version: STORAGE_VERSION, recipes }, null, 2),
});

// Returns null when the recipe is fine, otherwise the name of the first
// field that is wrong, for example "title" or "ingredients".
export const findRecipeProblem = (recipe) => {
  // TODO
  return;
};

// Returns { ok: true, recipes } or { ok: false, error: { code, index?, field? } }
// codes: "notJson", "notBackup", "wrongVersion", "invalidRecipe", "duplicateIds"
export const parseBackup = (text) => {
  // TODO: parse, check the wrapper and the version, check every recipe,
  //       check that ids are unique, then clean each recipe with editRecipe(recipe, recipe)
  return;
};

export const mergeRecipes = (existing, incoming) => {
  // TODO: { recipes, added, skipped }
  //       keep the existing recipes in order, then add the incoming ones
  //       whose id is not already there
  return;
};
