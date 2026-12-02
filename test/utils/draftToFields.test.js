import { describe, expect, test } from "vitest";
import {
  draftToFields,
  isBlank,
  isRowEmpty,
  recipeToDraft,
} from "../../src/utils/draft";
import { createRecipe } from "../../src/utils/recipe";
import { sampleRecipes } from "../../src/data/sampleRecipes";

// draftToFields turns a form draft (all text) into the plain fields that
// createRecipe accepts. It is only called on a draft that has already passed
// validateDraft, so it does not check anything. It converts.
//
// Blank optional text becomes null, and a blank meals value becomes null too:
// the default of 1 is createRecipe's job, so it lives in one place.

// Helpers to build drafts. Only the fields a test cares about are written out.
const draft = (overrides = {}) => ({
  title: "Pasta",
  sourceName: "",
  sourceURL: "",
  mealsQty: "",
  tags: "",
  ingredients: [],
  modifiedIngredients: [],
  ...overrides,
});

const row = (overrides = {}) => ({
  rowId: "row-1",
  quantity: "",
  unit: "",
  name: "",
  ...overrides,
});

const modifiedRow = (overrides = {}) => row({ note: "", ...overrides });

describe("isBlank", () => {
  test.each([
    ["", true],
    ["   ", true],
    ["a", false],
    [" a ", false],
  ])("isBlank(%j) is %s", (input, expected) => {
    expect(isBlank(input)).toBe(expected);
  });
});

describe("isRowEmpty", () => {
  test("a row with nothing in it is empty", () => {
    expect(isRowEmpty(row())).toBe(true);
  });

  test("a row with only spaces is empty", () => {
    expect(isRowEmpty(row({ quantity: "  ", name: "   " }))).toBe(true);
  });

  test.each([
    ["a name", { name: "suolaa" }],
    ["a quantity", { quantity: "2" }],
    ["a unit", { unit: "dl" }],
  ])("a row with %s is not empty", (_label, fields) => {
    expect(isRowEmpty(row(fields))).toBe(false);
  });

  test("a modified row with only a note is not empty", () => {
    expect(isRowEmpty(modifiedRow({ note: "lisäys" }))).toBe(false);
  });
});

describe("draftToFields", () => {
  describe("simple fields", () => {
    test("a draft with only a title gives null and empty values", () => {
      expect(draftToFields(draft())).toStrictEqual({
        title: "Pasta",
        sourceName: null,
        sourceURL: null,
        mealsQty: null,
        tags: [],
        ingredients: [],
        modifiedIngredients: [],
      });
    });

    test("a full draft is converted field by field", () => {
      const result = draftToFields(
        draft({
          title: "Makaroonilaatikko",
          sourceName: "Mummon keittokirja",
          sourceURL: "https://example.com/makaroonilaatikko",
          mealsQty: "4",
          tags: "arkiruoka, uuni",
        }),
      );

      expect(result.title).toBe("Makaroonilaatikko");
      expect(result.sourceName).toBe("Mummon keittokirja");
      expect(result.sourceURL).toBe("https://example.com/makaroonilaatikko");
      expect(result.mealsQty).toBe(4);
      expect(result.tags).toStrictEqual(["arkiruoka", "uuni"]);
    });

    test("text is trimmed", () => {
      const result = draftToFields(
        draft({
          title: "  Pasta  ",
          sourceName: " Mummon keittokirja ",
          sourceURL: " https://example.com ",
        }),
      );

      expect(result.title).toBe("Pasta");
      expect(result.sourceName).toBe("Mummon keittokirja");
      expect(result.sourceURL).toBe("https://example.com");
    });

    test.each([[""], ["   "]])("blank source text %j becomes null", (text) => {
      const result = draftToFields(
        draft({ sourceName: text, sourceURL: text }),
      );

      expect(result.sourceName).toBeNull();
      expect(result.sourceURL).toBeNull();
    });
  });

  describe("meals", () => {
    test.each([
      ["4", 4],
      ["12", 12],
      [" 4 ", 4],
      ["", null], // createRecipe supplies the default of 1
      ["   ", null],
    ])("turns %j into %j", (text, expected) => {
      expect(draftToFields(draft({ mealsQty: text })).mealsQty).toBe(expected);
    });
  });

  describe("tags", () => {
    test.each([
      ["pasta, #uuni  Pasta", ["pasta", "uuni"]],
      ["", []],
      ["   ", []],
    ])("turns %j into %j", (text, expected) => {
      expect(draftToFields(draft({ tags: text })).tags).toStrictEqual(expected);
    });
  });

  describe("ingredient rows", () => {
    test.each([
      ["2", 2],
      ["0,5", 0.5],
      ["0.5", 0.5],
      ["0", 0], // zero is a real quantity, not "missing"
      ["", null],
      ["  ", null],
    ])("turns the quantity %j into %j", (text, expected) => {
      const result = draftToFields(
        draft({ ingredients: [row({ quantity: text, name: "kermaa" })] }),
      );

      expect(result.ingredients[0].quantity).toBe(expected);
    });

    test("a full row is converted", () => {
      const result = draftToFields(
        draft({
          ingredients: [row({ quantity: "2,5", unit: "dl", name: "kermaa" })],
        }),
      );

      expect(result.ingredients).toStrictEqual([
        { quantity: 2.5, unit: "dl", name: "kermaa" },
      ]);
    });

    test("a blank unit becomes null", () => {
      const result = draftToFields(
        draft({ ingredients: [row({ name: "suolaa" })] }),
      );

      expect(result.ingredients).toStrictEqual([
        { quantity: null, unit: null, name: "suolaa" },
      ]);
    });

    test("the name is trimmed", () => {
      const result = draftToFields(
        draft({ ingredients: [row({ name: "  kermaa " })] }),
      );

      expect(result.ingredients[0].name).toBe("kermaa");
    });

    test("the temporary rowId is not in the result", () => {
      const result = draftToFields(
        draft({ ingredients: [row({ name: "suolaa" })] }),
      );

      expect(result.ingredients[0]).not.toHaveProperty("rowId");
    });

    test("empty rows are dropped and the order is kept", () => {
      const result = draftToFields(
        draft({
          ingredients: [
            row({ rowId: "row-1", name: "a" }),
            row({ rowId: "row-2" }),
            row({ rowId: "row-3", name: "b" }),
            row({ rowId: "row-4", quantity: "  ", name: "  " }),
            row({ rowId: "row-5", name: "c" }),
          ],
        }),
      );

      expect(result.ingredients.map((item) => item.name)).toStrictEqual([
        "a",
        "b",
        "c",
      ]);
    });

    test("normal rows have no note", () => {
      const result = draftToFields(
        draft({ ingredients: [row({ name: "suolaa" })] }),
      );

      expect(result.ingredients[0]).not.toHaveProperty("note");
    });
  });

  describe("modified ingredient rows", () => {
    test("a full row with a note is converted", () => {
      const result = draftToFields(
        draft({
          modifiedIngredients: [
            modifiedRow({
              quantity: "150",
              unit: "g",
              name: "pekonia",
              note: "lisäys",
            }),
          ],
        }),
      );

      expect(result.modifiedIngredients).toStrictEqual([
        { quantity: 150, unit: "g", name: "pekonia", note: "lisäys" },
      ]);
    });

    test("a blank note becomes null", () => {
      const result = draftToFields(
        draft({ modifiedIngredients: [modifiedRow({ name: "feta" })] }),
      );

      expect(result.modifiedIngredients).toStrictEqual([
        { quantity: null, unit: null, name: "feta", note: null },
      ]);
    });

    test("the note is trimmed", () => {
      const result = draftToFields(
        draft({
          modifiedIngredients: [
            modifiedRow({ name: "feta", note: "  korvaa juusto " }),
          ],
        }),
      );

      expect(result.modifiedIngredients[0].note).toBe("korvaa juusto");
    });

    test("a quantity of zero is kept", () => {
      const result = draftToFields(
        draft({
          modifiedIngredients: [
            modifiedRow({ quantity: "0", unit: "g", name: "jauhelihaa" }),
          ],
        }),
      );

      expect(result.modifiedIngredients[0].quantity).toBe(0);
    });

    test("empty modified rows are dropped", () => {
      const result = draftToFields(
        draft({ modifiedIngredients: [modifiedRow(), modifiedRow()] }),
      );

      expect(result.modifiedIngredients).toStrictEqual([]);
    });
  });

  describe("purity", () => {
    test("does not change the draft", () => {
      const original = draft({
        tags: "Pasta, uuni",
        ingredients: [row({ quantity: "0,5", unit: "dl", name: " kermaa " })],
        modifiedIngredients: [modifiedRow({ name: "feta", note: " x " })],
      });
      const copy = structuredClone(original);

      draftToFields(original);

      expect(original).toStrictEqual(copy);
    });
  });
});

/*
// The best test of the pair: recipe -> draft -> fields -> recipe.
// id and createdAt are made again by createRecipe, and lastCookedAt is not in
// the form, so the edit page has to carry those three over from the old recipe.
describe("round trip: recipeToDraft and draftToFields", () => {
  const expectedAfterTrip = (recipe) => ({
    ...recipe,
    id: expect.any(String),
    createdAt: expect.any(String),
    lastCookedAt: null,
  });

  const roundTrip = (recipe) =>
    createRecipe(draftToFields(recipeToDraft(recipe)));

  test("a recipe with only a title", () => {
    const recipe = createRecipe({ title: "Pannukakku" });

    expect(roundTrip(recipe)).toStrictEqual(expectedAfterTrip(recipe));
  });

  test("a recipe with every kind of value", () => {
    const recipe = createRecipe({
      title: "Makaroonilaatikko",
      sourceName: "Mummon keittokirja",
      sourceURL: "https://example.com/makaroonilaatikko",
      mealsQty: 4,
      tags: ["arkiruoka", "uuni"],
      ingredients: [
        { quantity: 2, unit: "dl", name: "kermaa" },
        { quantity: 0.5, unit: "kg", name: "porkkanaa" },
        { quantity: 1.25, name: "sipulia" },
        { name: "suolaa" },
      ],
      modifiedIngredients: [
        { quantity: 150, unit: "g", name: "pekonia", note: "lisäys" },
        { quantity: 0, unit: "g", name: "jauhelihaa", note: "jätä pois" },
        { name: "feta" },
      ],
    });

    expect(roundTrip(recipe)).toStrictEqual(expectedAfterTrip(recipe));
  });

  test.each(sampleRecipes.map((recipe) => [recipe.title, recipe]))(
    "the sample recipe %s",
    (_title, recipe) => {
      expect(roundTrip(recipe)).toStrictEqual(expectedAfterTrip(recipe));
    },
  );
});*/
