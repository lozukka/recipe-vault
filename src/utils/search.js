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

export const filterByTags = (recipes, selectedTags) =>
  recipes.filter((recipe) =>
    selectedTags.every((tag) => recipe.tags.includes(tag)),
  );

export const getAllTags = (recipes) => {
  const counts = new Map();

  recipes.forEach((recipe) => {
    recipe.tags.forEach((tag) => {
      counts.set(tag, (counts.get(tag) ?? 0) + 1);
    });
  });
  return [...counts]
    .map(([tag, count]) => ({ tag, count }))
    .sort((a, b) => a.tag.localeCompare(b.tag, "fi"));
};

const byTitle = (a, b) => a.title.localeCompare(b.title, "fi");

const byLastCooked = (a, b) => {
  const aNever = !a.lastCookedAt;
  const bNever = !b.lastCookedAt;

  if (aNever && bNever) return byTitle(a, b); // neither cooked: by title
  if (aNever) return -1; // only a never cooked: a first
  if (bNever) return 1; // only b never cooked: b first

  if (a.lastCookedAt < b.lastCookedAt) return -1; // a is older: a first
  if (a.lastCookedAt > b.lastCookedAt) return 1; // b is older: b first

  return byTitle(a, b); // same date: by title
};

export const sortRecipes = (recipes, sort = "title") => {
  const compare = sort === "lastCooked" ? byLastCooked : byTitle;

  return [...recipes].sort(compare);
};

export const findRecipes = (
  recipes,
  { query = "", tags = [], sort = "title" } = {},
) =>
  sortRecipes(
    filterByTags(recipes, tags).filter((recipe) => matchesQuery(recipe, query)),
    sort,
  );

export const includeSelected = (tags, selected) => {
  const existing = new Set(tags.map(({ tag }) => tag));

  const missing = [...new Set(selected)]
    .filter((tag) => !existing.has(tag))
    .map((tag) => ({ tag, count: 0 }));

  return [...tags, ...missing].sort((a, b) => a.tag.localeCompare(b.tag, "fi"));
};
