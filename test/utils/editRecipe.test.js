import { describe, expect, test } from "vitest";
import { createRecipe, editRecipe } from "../../src/utils/recipe";

// editRecipe(recipe, fields) makes the recipe that gets saved after an edit.
// The form's fields REPLACE the old values (they are not merged), and
// the three things the form does not edit are kept from the old recipe:
// id, createdAt and lastCookedAt.

const oldRecipe = () =>
  createRecipe({
    title: "Makaroonilaatikko",
    sourceName: "Mummon keittokirja",
    sourceURL: "https://example.com/makaroonilaatikko",
    mealsQty: 4,
    tags: ["arkiruoka", "uuni"],
    ingredients: [{ quantity: 300, unit: "g", name: "makaronia" }],
    modifiedIngredients: [
      { quantity: 150, unit: "g", name: "pekonia", note: "lisäys" },
    ],
    lastCookedAt: "2026-10-28T12:00:00.000Z",
  });

describe("editRecipe", () => {
  describe("what is kept from the old recipe", () => {
    test("keeps the id", () => {
      const recipe = oldRecipe();

      expect(editRecipe(recipe, { title: "Uusi nimi" }).id).toBe(recipe.id);
    });

    test("keeps createdAt", () => {
      const recipe = oldRecipe();

      expect(editRecipe(recipe, { title: "Uusi nimi" }).createdAt).toBe(
        recipe.createdAt,
      );
    });

    test("keeps lastCookedAt when the recipe has been cooked", () => {
      const recipe = oldRecipe();

      expect(editRecipe(recipe, { title: "Uusi nimi" }).lastCookedAt).toBe(
        "2026-10-28T12:00:00.000Z",
      );
    });

    test("keeps lastCookedAt as null when the recipe has not been cooked", () => {
      const recipe = createRecipe({ title: "Pasta" });

      expect(editRecipe(recipe, { title: "Pasta" }).lastCookedAt).toBeNull();
    });
  });

  describe("what is replaced", () => {
    test("every field the form gives replaces the old value", () => {
      const recipe = oldRecipe();

      const result = editRecipe(recipe, {
        title: "Uusi nimi",
        sourceName: "Toinen kirja",
        sourceURL: "https://example.com/toinen",
        mealsQty: 2,
        tags: ["nopea"],
        ingredients: [{ quantity: 1, unit: "dl", name: "kermaa" }],
        modifiedIngredients: [],
      });

      expect(result).toStrictEqual({
        id: recipe.id,
        title: "Uusi nimi",
        sourceName: "Toinen kirja",
        sourceURL: "https://example.com/toinen",
        mealsQty: 2,
        ingredients: [{ quantity: 1, unit: "dl", name: "kermaa" }],
        modifiedIngredients: [],
        tags: ["nopea"],
        createdAt: recipe.createdAt,
        lastCookedAt: "2026-10-28T12:00:00.000Z",
      });
    });

    test("values that are cleared in the form are cleared in the recipe", () => {
      const recipe = oldRecipe();

      const result = editRecipe(recipe, {
        title: "Makaroonilaatikko",
        sourceName: null,
        sourceURL: null,
        tags: [],
        ingredients: [],
        modifiedIngredients: [],
      });

      expect(result.sourceName).toBeNull();
      expect(result.sourceURL).toBeNull();
      expect(result.tags).toStrictEqual([]);
      expect(result.ingredients).toStrictEqual([]);
      expect(result.modifiedIngredients).toStrictEqual([]);
    });

    test("fields that are left out get the defaults, not the old values", () => {
      const recipe = oldRecipe();

      const result = editRecipe(recipe, { title: "Uusi nimi" });

      expect(result.sourceName).toBeNull();
      expect(result.mealsQty).toBe(1);
      expect(result.tags).toStrictEqual([]);
      expect(result.ingredients).toStrictEqual([]);
    });
  });

  describe("cleaning", () => {
    test("applies the same cleaning as createRecipe", () => {
      const recipe = oldRecipe();

      const result = editRecipe(recipe, {
        title: "  Uusi nimi  ",
        sourceName: "   ",
        ingredients: [{ quantity: 2, unit: "", name: "  kermaa " }],
      });

      expect(result.title).toBe("Uusi nimi");
      expect(result.sourceName).toBeNull();
      expect(result.ingredients).toStrictEqual([
        { quantity: 2, unit: null, name: "kermaa" },
      ]);
    });

    test("a blank meals value gets the default of 1", () => {
      const recipe = oldRecipe();

      expect(editRecipe(recipe, { title: "X", mealsQty: null }).mealsQty).toBe(
        1,
      );
    });
  });

  describe("purity", () => {
    test("returns a new object", () => {
      const recipe = oldRecipe();

      expect(editRecipe(recipe, { title: "Uusi nimi" })).not.toBe(recipe);
    });

    test("does not change the old recipe", () => {
      const recipe = oldRecipe();
      const copy = structuredClone(recipe);

      editRecipe(recipe, { title: "Uusi nimi", tags: [] });

      expect(recipe).toStrictEqual(copy);
    });
  });
});
