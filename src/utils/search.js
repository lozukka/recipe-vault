const normalize = (text) => text.trim().toLocaleLowerCase("fi");

// Everything a search looks at, as a list of texts
const searchableTexts = (recipe) =>
  [
    recipe.title,
    recipe.sourceName ?? "",
    ...recipe.tags,
    ...recipe.ingredients.map((ingredient) => ingredient.name),
    ...recipe.modifiedIngredients.map((ingredient) => ingredient.name),
  ].map(normalize);

const queryWords = (query) =>
  normalize(query)
    .split(/\s+/)
    .map((word) => word.replace(/^#+/, ""))
    .filter(Boolean);

export const matchesQuery = (recipe, query) => {
  const words = queryWords(query);
  const texts = searchableTexts(recipe);

  // Every word has to be contained in at least one of the texts.
  return words.every((word) => texts.some((text) => text.includes(word)));
};

export const filterByTags = (recipes, selectedTags) => {
  // TODO: only the recipes that have ALL the selected tags. None selected = all.
};

export const getAllTags = (recipes) => {
  // TODO: the unique tags with how many recipes use each, sorted alphabetically (fi)
};

export const sortRecipes = (recipes) => {
  // TODO: a NEW list, alphabetical by title (fi). Don't change the old one.
};

export const findRecipes = (recipes, { query = "", tags = [] }) => {
  // TODO: filter by tags, then by query, then sort
};
