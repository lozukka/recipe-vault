import { describe, expect, test } from "vitest";
import {
  createBackupFile,
  findRecipeProblem,
  mergeRecipes,
  parseBackup,
} from "../../src/utils/backup";
import { createRecipe } from "../../src/utils/recipe";
import { STORAGE_VERSION } from "../../src/constants";
import { sampleRecipes } from "../../src/data/sampleRecipes";

// The backup file has the same format as the stored data:
//   { version, recipes: [...] }
//
// Decisions these tests record:
//  - a file is checked completely first. If anything is wrong, nothing is
//    imported, and the error says what and where (all or nothing).
//  - id, title and createdAt are required. Everything else may be missing
//    (older files do not have sourceName) and then gets its default, but if it
//    is there, it must have the right type.
//  - unknown extra fields are dropped, not rejected.
//  - importing merges: a recipe whose id already exists is skipped, so an
//    import never destroys anything.

const fullRecipe = (overrides = {}) => ({
  ...createRecipe({
    title: "Makaroonilaatikko",
    sourceName: "Mummon keittokirja",
    sourceURL: "https://example.com/makaroonilaatikko",
    mealsQty: 4,
    tags: ["arkiruoka", "uuni"],
    ingredients: [
      { quantity: 2, unit: "dl", name: "kermaa" },
      { name: "suolaa" },
    ],
    modifiedIngredients: [
      { quantity: 150, unit: "g", name: "pekonia", note: "lisäys" },
    ],
    lastCookedAt: "2026-10-28T12:00:00.000Z",
  }),
  ...overrides,
});

const without = (recipe, ...fields) => {
  const copy = { ...recipe };
  fields.forEach((field) => delete copy[field]);
  return copy;
};

const fileOf = (recipes, version = STORAGE_VERSION) =>
  JSON.stringify({ version, recipes });

describe("createBackupFile", () => {
  test("makes a filename from the date", () => {
    const { filename } = createBackupFile(
      [],
      new Date("2026-12-16T12:00:00.000Z"),
    );

    expect(filename).toBe("reseptiholvi-2026-12-16.json");
  });

  test("pads the month and the day with zeros", () => {
    const { filename } = createBackupFile(
      [],
      new Date("2026-03-05T12:00:00.000Z"),
    );

    expect(filename).toBe("reseptiholvi-2026-03-05.json");
  });

  test("uses today's date when no date is given", () => {
    expect(createBackupFile([]).filename).toMatch(
      /^reseptiholvi-\d{4}-\d{2}-\d{2}\.json$/,
    );
  });

  test("the content is the stored format with the recipes inside", () => {
    const recipes = [fullRecipe(), createRecipe({ title: "Pannukakku" })];

    const { content } = createBackupFile(recipes);

    expect(JSON.parse(content)).toStrictEqual({
      version: STORAGE_VERSION,
      recipes,
    });
  });

  test("the content is indented so a person can read it", () => {
    const { content } = createBackupFile([createRecipe({ title: "Pasta" })]);

    expect(content).toContain('\n  "version"');
  });

  test("an empty list makes a valid file", () => {
    const { content } = createBackupFile([]);

    expect(JSON.parse(content)).toStrictEqual({
      version: STORAGE_VERSION,
      recipes: [],
    });
  });

  test("does not change the recipes", () => {
    const recipes = Object.freeze([Object.freeze(fullRecipe())]);

    expect(() => createBackupFile(recipes)).not.toThrow();
  });
});
/*
describe("findRecipeProblem", () => {
  // Gives null when the recipe is fine, otherwise the name of the first field
  // that is wrong. The fields are checked in this order: id, title, createdAt,
  // lastCookedAt, mealsQty, sourceName, sourceURL, tags, ingredients,
  // modifiedIngredients.

  describe("recipes that are fine", () => {
    test.each([
      ["a full recipe", fullRecipe()],
      ["a recipe with only a title", createRecipe({ title: "Pannukakku" })],
      [
        "a recipe from an older version, without sourceName",
        without(fullRecipe(), "sourceName"),
      ],
      ["a recipe without lastCookedAt", without(fullRecipe(), "lastCookedAt")],
      ["a recipe with an extra unknown field", fullRecipe({ color: "red" })],
      [
        "a recipe without lists and tags",
        without(fullRecipe(), "ingredients", "modifiedIngredients", "tags"),
      ],
    ])("accepts %s", (_label, recipe) => {
      expect(findRecipeProblem(recipe)).toBeNull();
    });

    test.each([
      ["lastCookedAt", { lastCookedAt: null }],
      ["mealsQty", { mealsQty: null }],
      ["sourceName", { sourceName: null }],
      ["sourceURL", { sourceURL: null }],
    ])("accepts null for %s", (_field, patch) => {
      expect(findRecipeProblem(fullRecipe(patch))).toBeNull();
    });
  });

  describe("something that is not a recipe", () => {
    test.each([[null], [undefined], ["text"], [42], [[]]])(
      "rejects %j",
      (value) => {
        expect(findRecipeProblem(value)).toBe("recipe");
      },
    );
  });

  describe("fields with a wrong value", () => {
    test.each([
      ["a missing id", { id: undefined }, "id"],
      ["an empty id", { id: "" }, "id"],
      ["an id that is not text", { id: 42 }, "id"],
      ["a missing title", { title: undefined }, "title"],
      ["an empty title", { title: "" }, "title"],
      ["a title of only spaces", { title: "   " }, "title"],
      ["a title that is not text", { title: 42 }, "title"],
      ["a missing createdAt", { createdAt: undefined }, "createdAt"],
      ["a createdAt that is not text", { createdAt: 42 }, "createdAt"],
      [
        "a createdAt that is not a date",
        { createdAt: "yesterday" },
        "createdAt",
      ],
      ["a lastCookedAt that is not text", { lastCookedAt: 42 }, "lastCookedAt"],
      [
        "a lastCookedAt that is not a date",
        { lastCookedAt: "yesterday" },
        "lastCookedAt",
      ],
      ["a mealsQty of zero", { mealsQty: 0 }, "mealsQty"],
      ["a negative mealsQty", { mealsQty: -1 }, "mealsQty"],
      ["a mealsQty with decimals", { mealsQty: 1.5 }, "mealsQty"],
      ["a mealsQty that is text", { mealsQty: "4" }, "mealsQty"],
      ["a sourceName that is not text", { sourceName: 42 }, "sourceName"],
      ["a sourceURL that is not text", { sourceURL: 42 }, "sourceURL"],
      ["tags that are not a list", { tags: "pasta" }, "tags"],
      ["a tag that is not text", { tags: ["pasta", 1] }, "tags"],
      ["a tag that is null", { tags: [null] }, "tags"],
    ])("rejects %s", (_label, patch, field) => {
      expect(findRecipeProblem(fullRecipe(patch))).toBe(field);
    });

    test("reports the first problem when there are several", () => {
      expect(findRecipeProblem(fullRecipe({ id: 5, title: "" }))).toBe("id");
      expect(findRecipeProblem(fullRecipe({ title: "", tags: "x" }))).toBe(
        "title",
      );
    });
  });

  // The same rules apply to both lists of ingredients.
  describe.each(["ingredients", "modifiedIngredients"])("%s", (field) => {
    test.each([
      ["an empty list", []],
      ["a name only", [{ name: "suolaa" }]],
      ["a full ingredient", [{ quantity: 2, unit: "dl", name: "kermaa" }]],
      ["a quantity of zero", [{ quantity: 0, unit: "g", name: "jauhelihaa" }]],
      ["null quantity and unit", [{ quantity: null, unit: null, name: "x" }]],
    ])("accepts %s", (_label, value) => {
      expect(findRecipeProblem(fullRecipe({ [field]: value }))).toBeNull();
    });

    test.each([
      ["something that is not a list", "kerma"],
      ["a null in the list", [null]],
      ["text in the list", ["kerma"]],
      ["an ingredient without a name", [{ quantity: 2, unit: "dl" }]],
      ["a blank name", [{ name: "   " }]],
      ["a name that is not text", [{ name: 5 }]],
      ["a quantity that is text", [{ name: "x", quantity: "2" }]],
      ["a negative quantity", [{ name: "x", quantity: -1 }]],
      ["an infinite quantity", [{ name: "x", quantity: Infinity }]],
      ["a unit that is not in the unit list", [{ name: "x", unit: "xyz" }]],
      ["a unit that is not text", [{ name: "x", unit: 5 }]],
      ["a bad ingredient after good ones", [{ name: "a" }, { name: "b" }, {}]],
    ])("rejects %s", (_label, value) => {
      expect(findRecipeProblem(fullRecipe({ [field]: value }))).toBe(field);
    });
  });

  describe("the note of a modified ingredient", () => {
    test.each([[null], ["lisäys"], [undefined]])("accepts %j", (note) => {
      const recipe = fullRecipe({
        modifiedIngredients: [{ name: "pekonia", note }],
      });

      expect(findRecipeProblem(recipe)).toBeNull();
    });

    test("rejects a note that is not text", () => {
      const recipe = fullRecipe({
        modifiedIngredients: [{ name: "pekonia", note: 5 }],
      });

      expect(findRecipeProblem(recipe)).toBe("modifiedIngredients");
    });
  });
});*/
/*
describe("parseBackup", () => {
  describe("a file that is not usable", () => {
    test.each([
      [""],
      ["{not json"],
      ["just some text"],
      [undefined],
      [null],
      [42],
    ])("%j is not JSON", (text) => {
      expect(parseBackup(text)).toStrictEqual({
        ok: false,
        error: { code: "notJson" },
      });
    });

    test.each([
      ["a list", "[]"],
      ["a number", "42"],
      ["null", "null"],
      [
        "an object without recipes",
        JSON.stringify({ version: STORAGE_VERSION }),
      ],
      [
        "recipes that are not a list",
        JSON.stringify({ version: STORAGE_VERSION, recipes: "oops" }),
      ],
    ])("%s is not a backup file", (_label, text) => {
      expect(parseBackup(text)).toStrictEqual({
        ok: false,
        error: { code: "notBackup" },
      });
    });

    test.each([
      ["a newer version", fileOf([], STORAGE_VERSION + 1)],
      ["an older version", fileOf([], STORAGE_VERSION - 1)],
      ["no version", JSON.stringify({ recipes: [] })],
    ])("%s is rejected", (_label, text) => {
      expect(parseBackup(text)).toStrictEqual({
        ok: false,
        error: { code: "wrongVersion" },
      });
    });
  });

  describe("recipes that are not usable", () => {
    test("says which recipe is wrong and what is wrong with it", () => {
      const text = fileOf([
        fullRecipe(),
        fullRecipe({ title: "" }),
        fullRecipe(),
      ]);

      expect(parseBackup(text)).toStrictEqual({
        ok: false,
        error: { code: "invalidRecipe", index: 1, field: "title" },
      });
    });

    test("something in the list that is not a recipe", () => {
      expect(parseBackup(fileOf([null]))).toStrictEqual({
        ok: false,
        error: { code: "invalidRecipe", index: 0, field: "recipe" },
      });
    });

    test("one bad recipe stops the whole import", () => {
      const result = parseBackup(fileOf([fullRecipe(), { id: "x" }]));

      expect(result.ok).toBe(false);
      expect(result).not.toHaveProperty("recipes");
    });

    test("two recipes with the same id", () => {
      const first = fullRecipe();
      const second = fullRecipe({ id: first.id });

      expect(parseBackup(fileOf([first, second]))).toStrictEqual({
        ok: false,
        error: { code: "duplicateIds", id: first.id },
      });
    });
  });

  describe("a good file", () => {
    test("gives the recipes back", () => {
      const recipes = [fullRecipe(), createRecipe({ title: "Pannukakku" })];

      expect(parseBackup(fileOf(recipes))).toStrictEqual({
        ok: true,
        recipes,
      });
    });

    test("an empty list of recipes is fine", () => {
      expect(parseBackup(fileOf([]))).toStrictEqual({ ok: true, recipes: [] });
    });

    test("a file from an older version, without sourceName, gets the default", () => {
      const recipe = fullRecipe();
      const oldRecipe = without(recipe, "sourceName");

      expect(parseBackup(fileOf([oldRecipe]))).toStrictEqual({
        ok: true,
        recipes: [{ ...recipe, sourceName: null }],
      });
    });

    test("a missing lastCookedAt becomes null", () => {
      const recipe = fullRecipe();

      expect(
        parseBackup(fileOf([without(recipe, "lastCookedAt")])).recipes[0]
          .lastCookedAt,
      ).toBeNull();
    });

    test("missing lists and tags become empty lists", () => {
      const recipe = fullRecipe();
      const bare = without(
        recipe,
        "ingredients",
        "modifiedIngredients",
        "tags",
      );

      const [result] = parseBackup(fileOf([bare])).recipes;

      expect(result.ingredients).toStrictEqual([]);
      expect(result.modifiedIngredients).toStrictEqual([]);
      expect(result.tags).toStrictEqual([]);
    });

    test("unknown fields are dropped", () => {
      const recipe = fullRecipe();

      expect(
        parseBackup(fileOf([{ ...recipe, color: "red" }])).recipes,
      ).toStrictEqual([recipe]);
    });

    test("text is cleaned in the same way as in the form", () => {
      const recipe = fullRecipe({
        title: "  Pasta  ",
        ingredients: [{ name: " kermaa " }],
      });

      const [result] = parseBackup(fileOf([recipe])).recipes;

      expect(result.title).toBe("Pasta");
      expect(result.ingredients).toStrictEqual([
        { quantity: null, unit: null, name: "kermaa" },
      ]);
    });

    test("keeps id, createdAt and lastCookedAt as they were in the file", () => {
      const recipe = fullRecipe();

      const [result] = parseBackup(fileOf([recipe])).recipes;

      expect(result.id).toBe(recipe.id);
      expect(result.createdAt).toBe(recipe.createdAt);
      expect(result.lastCookedAt).toBe(recipe.lastCookedAt);
    });
  });

  describe("the round trip", () => {
    test("what is exported can be imported again, unchanged", () => {
      const recipes = [fullRecipe(), createRecipe({ title: "Pannukakku" })];

      const { content } = createBackupFile(recipes);

      expect(parseBackup(content)).toStrictEqual({ ok: true, recipes });
    });

    test("works for the sample recipes too", () => {
      const { content } = createBackupFile(sampleRecipes);

      expect(parseBackup(content)).toStrictEqual({
        ok: true,
        recipes: sampleRecipes,
      });
    });
  });
});*/

describe("mergeRecipes", () => {
  const pasta = () => createRecipe({ title: "Pasta" });
  const soup = () => createRecipe({ title: "Keitto" });
  const pizza = () => createRecipe({ title: "Pizza" });

  test("adds everything to an empty list", () => {
    const incoming = [pasta(), soup()];

    expect(mergeRecipes([], incoming)).toStrictEqual({
      recipes: incoming,
      added: 2,
      skipped: 0,
    });
  });

  test("adds new recipes after the existing ones, in order", () => {
    const existing = [pasta()];
    const incoming = [soup(), pizza()];

    const { recipes } = mergeRecipes(existing, incoming);

    expect(recipes).toStrictEqual([...existing, ...incoming]);
  });

  test("skips a recipe whose id already exists, and counts it", () => {
    const existing = [pasta(), soup()];
    const incoming = [existing[0], pizza()];

    const result = mergeRecipes(existing, incoming);

    expect(result.recipes.map((recipe) => recipe.title)).toStrictEqual([
      "Pasta",
      "Keitto",
      "Pizza",
    ]);
    expect(result.added).toBe(1);
    expect(result.skipped).toBe(1);
  });

  test("keeps the existing version when the same id comes with other values", () => {
    const existing = [pasta()];
    const changed = { ...existing[0], title: "Pasta, muutettu" };

    const { recipes } = mergeRecipes(existing, [changed]);

    expect(recipes).toStrictEqual(existing);
  });

  test("when everything already exists, nothing is added", () => {
    const existing = [pasta(), soup()];

    expect(mergeRecipes(existing, [...existing])).toStrictEqual({
      recipes: existing,
      added: 0,
      skipped: 2,
    });
  });

  test("importing nothing changes nothing", () => {
    const existing = [pasta()];

    expect(mergeRecipes(existing, [])).toStrictEqual({
      recipes: existing,
      added: 0,
      skipped: 0,
    });
  });

  test("two recipes with the same title but different ids are both kept", () => {
    const existing = [pasta()];
    const incoming = [pasta()];

    expect(mergeRecipes(existing, incoming).recipes).toHaveLength(2);
  });

  test("does not change the lists it is given", () => {
    const existing = Object.freeze([pasta()]);
    const incoming = Object.freeze([soup()]);

    mergeRecipes(existing, incoming);

    expect(existing).toHaveLength(1);
    expect(incoming).toHaveLength(1);
  });
});
