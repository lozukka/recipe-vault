import { describe, expect, test } from "vitest";
import {
  createEmptyDraft,
  createEmptyRow,
  recipeToDraft,
} from "../../src/utils/draft";
import { createRecipe } from "../../src/utils/recipe";

describe("recipeToDraft", () => {
  describe("simple fields", () => {
    test("a recipe with only a title gives empty text for the rest", () => {
      const recipe = createRecipe({ title: "Pannukakku" });

      expect(recipeToDraft(recipe)).toStrictEqual({
        title: "Pannukakku",
        sourceName: "",
        sourceURL: "",
        mealsQty: "1", // createRecipe's default
        tags: "",
        ingredients: [],
        modifiedIngredients: [],
      });
    });

    test("a full recipe turns every field into text", () => {
      const recipe = createRecipe({
        title: "Makaroonilaatikko",
        sourceName: "Mummon keittokirja",
        sourceURL: "https://example.com/makaroonilaatikko",
        mealsQty: 4,
        tags: ["arkiruoka", "uuni"],
      });

      const draft = recipeToDraft(recipe);

      expect(draft.title).toBe("Makaroonilaatikko");
      expect(draft.sourceName).toBe("Mummon keittokirja");
      expect(draft.sourceURL).toBe("https://example.com/makaroonilaatikko");
      expect(draft.mealsQty).toBe("4");
      expect(draft.tags).toBe("arkiruoka, uuni");
    });

    test("fields missing from older stored data become empty text", () => {
      // a recipe saved before sourceName existed
      const oldRecipe = {
        id: "1",
        title: "Pasta",
        sourceURL: null,
        mealsQty: 2,
        ingredients: [],
        modifiedIngredients: [],
        tags: [],
        createdAt: "2026-10-01T12:00:00.000Z",
        lastCookedAt: null,
      };

      const draft = recipeToDraft(oldRecipe);

      expect(draft.sourceName).toBe("");
      expect(draft.sourceURL).toBe("");
    });

    test("only the editable fields are in the draft", () => {
      const draft = recipeToDraft(createRecipe({ title: "Pasta" }));

      expect(Object.keys(draft).sort()).toStrictEqual([
        "ingredients",
        "mealsQty",
        "modifiedIngredients",
        "sourceName",
        "sourceURL",
        "tags",
        "title",
      ]);
    });
  });

  describe("ingredient rows", () => {
    test.each([
      [
        "a full ingredient",
        { quantity: 2, unit: "dl", name: "kermaa" },
        { quantity: "2", unit: "dl", name: "kermaa" },
      ],
      [
        "a decimal quantity (comma in the text)",
        { quantity: 0.5, unit: "kg", name: "porkkanaa" },
        { quantity: "0,5", unit: "kg", name: "porkkanaa" },
      ],
      [
        "a name only",
        { name: "suolaa" },
        { quantity: "", unit: "", name: "suolaa" },
      ],
      [
        "a quantity of zero",
        { quantity: 0, unit: "g", name: "jauhelihaa" },
        { quantity: "0", unit: "g", name: "jauhelihaa" },
      ],
    ])("turns %s into text", (_label, ingredient, expectedFields) => {
      const recipe = createRecipe({
        title: "Pasta",
        ingredients: [ingredient],
      });

      expect(recipeToDraft(recipe).ingredients).toStrictEqual([
        { rowId: expect.any(String), ...expectedFields },
      ]);
    });

    test("keeps the order of the rows", () => {
      const recipe = createRecipe({
        title: "Pasta",
        ingredients: [{ name: "a" }, { name: "b" }, { name: "c" }],
      });

      const names = recipeToDraft(recipe).ingredients.map((row) => row.name);

      expect(names).toStrictEqual(["a", "b", "c"]);
    });

    test("every row gets its own id", () => {
      const recipe = createRecipe({
        title: "Pasta",
        ingredients: [{ name: "a" }, { name: "b" }],
        modifiedIngredients: [{ name: "c" }],
      });

      const draft = recipeToDraft(recipe);
      const ids = [...draft.ingredients, ...draft.modifiedIngredients].map(
        (row) => row.rowId,
      );

      expect(new Set(ids).size).toBe(3);
    });
  });

  describe("modified ingredient rows", () => {
    test("turns a modified ingredient with a note into text", () => {
      const recipe = createRecipe({
        title: "Makaroonilaatikko",
        modifiedIngredients: [
          { quantity: 150, unit: "g", name: "pekonia", note: "lisäys" },
        ],
      });

      expect(recipeToDraft(recipe).modifiedIngredients).toStrictEqual([
        {
          rowId: expect.any(String),
          quantity: "150",
          unit: "g",
          name: "pekonia",
          note: "lisäys",
        },
      ]);
    });

    test("a modified ingredient without a note gets an empty note", () => {
      const recipe = createRecipe({
        title: "Pasta",
        modifiedIngredients: [{ name: "feta" }],
      });

      expect(recipeToDraft(recipe).modifiedIngredients).toStrictEqual([
        {
          rowId: expect.any(String),
          quantity: "",
          unit: "",
          name: "feta",
          note: "",
        },
      ]);
    });

    test("normal ingredient rows have no note", () => {
      const recipe = createRecipe({
        title: "Pasta",
        ingredients: [{ name: "suolaa" }],
      });

      expect(recipeToDraft(recipe).ingredients[0]).not.toHaveProperty("note");
    });
  });

  describe("purity", () => {
    test("does not change the recipe", () => {
      const recipe = createRecipe({
        title: "Pasta",
        tags: ["pasta"],
        ingredients: [{ quantity: 0.5, unit: "dl", name: "kermaa" }],
      });
      const copy = structuredClone(recipe);

      recipeToDraft(recipe);

      expect(recipe).toStrictEqual(copy);
    });
  });
});

describe("createEmptyRow", () => {
  test("gives a row with empty text and an id", () => {
    expect(createEmptyRow()).toStrictEqual({
      rowId: expect.any(String),
      quantity: "",
      unit: "",
      name: "",
    });
  });

  test("can give a row with an empty note, for modified ingredients", () => {
    expect(createEmptyRow(true)).toStrictEqual({
      rowId: expect.any(String),
      quantity: "",
      unit: "",
      name: "",
      note: "",
    });
  });

  test("every row gets a different id", () => {
    expect(createEmptyRow().rowId).not.toBe(createEmptyRow().rowId);
  });
});

describe("createEmptyDraft", () => {
  test("starts with empty text and one empty ingredient row", () => {
    expect(createEmptyDraft()).toStrictEqual({
      title: "",
      sourceName: "",
      sourceURL: "",
      mealsQty: "",
      tags: "",
      ingredients: [
        { rowId: expect.any(String), quantity: "", unit: "", name: "" },
      ],
      modifiedIngredients: [],
    });
  });

  test("each call gives a separate draft", () => {
    const first = createEmptyDraft();
    const second = createEmptyDraft();

    first.ingredients.push(createEmptyRow());

    expect(second.ingredients).toHaveLength(1);
    expect(first.ingredients[0].rowId).not.toBe(second.ingredients[0].rowId);
  });
});
