import { describe, expect, test } from "vitest";
import { recipesReducer } from "../../src/context/recipesReducer";
import { createRecipe } from "../../src/utils/recipe";

// The "imported" action means: these recipes arrived from a backup file.
//   { type: "imported", recipes: [...] }
// The reducer merges them into the current list with mergeRecipes: recipes
// whose id already exists are skipped, so an import never changes or removes
// what is already there. The recipes have been checked and cleaned before
// they get here, so the reducer keeps them exactly as they are.

const pasta = () => createRecipe({ title: "Pasta" });
const soup = () => createRecipe({ title: "Keitto" });
const pizza = () => createRecipe({ title: "Pizza" });

const imported = (recipes) => ({ type: "imported", recipes });

describe("recipesReducer: imported", () => {
  test("adds the recipes to an empty list", () => {
    const incoming = [pasta(), soup()];

    expect(recipesReducer([], imported(incoming))).toStrictEqual(incoming);
  });

  test("adds the new recipes after the existing ones, in order", () => {
    const state = [pasta()];
    const incoming = [soup(), pizza()];

    expect(recipesReducer(state, imported(incoming))).toStrictEqual([
      ...state,
      ...incoming,
    ]);
  });

  test("skips a recipe whose id already exists", () => {
    const state = [pasta(), soup()];
    const incoming = [state[0], pizza()];

    const result = recipesReducer(state, imported(incoming));

    expect(result.map((recipe) => recipe.title)).toStrictEqual([
      "Pasta",
      "Keitto",
      "Pizza",
    ]);
  });

  test("keeps the existing version when the same id comes with other values", () => {
    const state = [pasta()];
    const changed = { ...state[0], title: "Pasta, muutettu" };

    expect(recipesReducer(state, imported([changed]))).toStrictEqual(state);
  });

  test("importing nothing leaves the list as it is", () => {
    const state = [pasta(), soup()];

    expect(recipesReducer(state, imported([]))).toStrictEqual(state);
  });

  test("importing the same recipes twice adds them only once", () => {
    const incoming = [pasta(), soup()];

    const once = recipesReducer([], imported(incoming));
    const twice = recipesReducer(once, imported(incoming));

    expect(twice).toStrictEqual(incoming);
  });

  test("the imported recipes keep their own ids and dates", () => {
    const recipe = createRecipe({
      title: "Pasta",
      lastCookedAt: "2026-10-28T12:00:00.000Z",
    });

    const [result] = recipesReducer([], imported([recipe]));

    expect(result.id).toBe(recipe.id);
    expect(result.createdAt).toBe(recipe.createdAt);
    expect(result.lastCookedAt).toBe("2026-10-28T12:00:00.000Z");
  });

  test("does not change the old list or the imported list", () => {
    const state = Object.freeze([pasta()]);
    const incoming = Object.freeze([soup()]);

    const result = recipesReducer(state, imported(incoming));

    expect(state).toHaveLength(1);
    expect(incoming).toHaveLength(1);
    expect(result).toHaveLength(2);
    expect(result).not.toBe(state);
  });
});
