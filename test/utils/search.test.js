import { describe, expect, test } from "vitest";
import {
  filterByTags,
  findRecipes,
  getAllTags,
  matchesQuery,
  sortRecipes,
} from "../../src/utils/search";
import { createRecipe } from "../../src/utils/recipe";

// The pure logic behind "Find": which recipes match a search, which have the
// selected tags, and in what order they are shown.
//
// Decisions these tests record:
//  - a search looks at the title, the source name, the tags, and the names of
//    both ingredient lists. Not quantities, units or notes.
//  - matching is case-insensitive (Finnish rules) and plain: the text must
//    CONTAIN the word. No stemming yet, and "a" is not folded into "ä".
//  - several words in a search: every word has to match something.
//  - several selected tags: a recipe needs ALL of them.
//  - default order is alphabetical by title (Finnish rules: ä and ö after z).
//    The "lastCooked" order shows never-cooked recipes first, then the ones
//    cooked longest ago.

const recipe = (fields) => createRecipe({ title: "Resepti", ...fields });
const titles = (recipes) => recipes.map((item) => item.title);

const makaroonilaatikko = () =>
  recipe({
    title: "Makaroonilaatikko",
    sourceName: "Mummon keittokirja",
    tags: ["arkiruoka", "uuni"],
    ingredients: [
      { quantity: 300, unit: "g", name: "makaronia" },
      { quantity: 4, unit: "dl", name: "maitoa" },
      { name: "mustapippuria" },
    ],
    modifiedIngredients: [
      { quantity: 150, unit: "g", name: "pekonia", note: "lisäys" },
    ],
  });

describe("matchesQuery", () => {
  describe("what is searched", () => {
    test.each([
      ["the title", "laatikko"],
      ["an ingredient", "maitoa"],
      ["a modified ingredient", "pekonia"],
      ["a tag", "arkiruoka"],
      ["the source name", "keittokirja"],
    ])("finds a match in %s", (_label, query) => {
      expect(matchesQuery(makaroonilaatikko(), query)).toBe(true);
    });

    test.each([
      ["a unit", "dl"],
      ["a quantity", "300"],
      ["a note", "lisäys"],
    ])("does not look at %s", (_label, query) => {
      expect(matchesQuery(makaroonilaatikko(), query)).toBe(false);
    });
  });

  describe("how words are matched", () => {
    test.each([["makaronia"], ["MAKARONIA"], ["MaKaRoNiA"]])(
      "ignores upper and lower case: %j",
      (query) => {
        expect(matchesQuery(makaroonilaatikko(), query)).toBe(true);
      },
    );

    test("ignores case for Finnish letters", () => {
      const item = recipe({ title: "Äidin lihapullat" });

      expect(matchesQuery(item, "äidin")).toBe(true);
      expect(matchesQuery(item, "ÄIDIN")).toBe(true);
    });

    test("does not treat a as ä", () => {
      const item = recipe({ title: "Äidin lihapullat" });

      expect(matchesQuery(item, "aidin")).toBe(false);
    });

    test("finds part of a word", () => {
      const item = recipe({ ingredients: [{ name: "tomaatteja" }] });

      expect(matchesQuery(item, "tomaat")).toBe(true);
    });

    // This documents the plain rule. If you add the "forgiving" Finnish rule
    // later, this is the test to change.
    test("does not know about word endings yet", () => {
      const item = recipe({ ingredients: [{ name: "tomaatteja" }] });

      expect(matchesQuery(item, "tomaatti")).toBe(false);
    });

    test.each([["#uuni"], ["#arkiruoka"]])(
      "a leading # on a word is ignored: %j",
      (query) => {
        expect(matchesQuery(makaroonilaatikko(), query)).toBe(true);
      },
    );

    test("spaces around the search are ignored", () => {
      expect(matchesQuery(makaroonilaatikko(), "  uuni  ")).toBe(true);
    });
  });

  describe("several words", () => {
    test.each([
      ["an ingredient and a tag", "makaronia uuni"],
      ["the same words in another order", "uuni makaronia"],
      ["a modified ingredient and the source", "pekonia keittokirja"],
      ["two parts of the title", "makaroo laatikko"],
    ])("matches %s", (_label, query) => {
      expect(matchesQuery(makaroonilaatikko(), query)).toBe(true);
    });

    test("does not match when one word is missing", () => {
      expect(matchesQuery(makaroonilaatikko(), "uuni sushi")).toBe(false);
    });
  });

  describe("an empty search", () => {
    test.each([[""], ["   "]])("%j matches everything", (query) => {
      expect(matchesQuery(makaroonilaatikko(), query)).toBe(true);
    });
  });
});

describe("filterByTags", () => {
  const pasta = recipe({ title: "Pasta", tags: ["pasta", "uuni"] });
  const keitto = recipe({ title: "Keitto", tags: ["keitto"] });
  const salaatti = recipe({ title: "Salaatti", tags: ["pasta", "kevyt"] });
  const tagless = recipe({ title: "Pannukakku" });
  const all = Object.freeze([pasta, keitto, salaatti, tagless]);

  test("with no tags selected, every recipe is kept", () => {
    expect(filterByTags(all, [])).toStrictEqual(all);
  });

  test("keeps the recipes that have the tag, in the same order", () => {
    expect(titles(filterByTags(all, ["pasta"]))).toStrictEqual([
      "Pasta",
      "Salaatti",
    ]);
  });

  test("with several tags, a recipe needs all of them", () => {
    expect(titles(filterByTags(all, ["pasta", "uuni"]))).toStrictEqual([
      "Pasta",
    ]);
  });

  test("gives nothing when the tags never appear together", () => {
    expect(filterByTags(all, ["pasta", "keitto"])).toStrictEqual([]);
  });

  test("gives nothing for a tag that no recipe has", () => {
    expect(filterByTags(all, ["sushi"])).toStrictEqual([]);
  });

  test("does not change the list it is given", () => {
    filterByTags(all, ["pasta"]);

    expect(all).toHaveLength(4);
  });
});

describe("getAllTags", () => {
  test("lists each tag once, with the number of recipes that use it", () => {
    const recipes = [
      recipe({ tags: ["pasta", "uuni"] }),
      recipe({ tags: ["pasta"] }),
      recipe({ tags: ["keitto"] }),
    ];

    expect(getAllTags(recipes)).toStrictEqual([
      { tag: "keitto", count: 1 },
      { tag: "pasta", count: 2 },
      { tag: "uuni", count: 1 },
    ]);
  });

  test("sorts in Finnish order, so ä and ö come after z", () => {
    const recipes = [recipe({ tags: ["ääkkönen", "zucchini", "arkiruoka"] })];

    expect(getAllTags(recipes).map((item) => item.tag)).toStrictEqual([
      "arkiruoka",
      "zucchini",
      "ääkkönen",
    ]);
  });

  test("gives an empty list when there are no recipes", () => {
    expect(getAllTags([])).toStrictEqual([]);
  });

  test("gives an empty list when no recipe has tags", () => {
    expect(getAllTags([recipe({}), recipe({})])).toStrictEqual([]);
  });

  test("does not change the list it is given", () => {
    const recipes = Object.freeze([recipe({ tags: ["b", "a"] })]);

    getAllTags(recipes);

    expect(recipes[0].tags).toStrictEqual(["b", "a"]);
  });
});

describe("sortRecipes", () => {
  describe("by title (the default)", () => {
    test("is alphabetical and ignores upper and lower case", () => {
      const recipes = [
        recipe({ title: "Pizza" }),
        recipe({ title: "keitto" }),
        recipe({ title: "Makaroni" }),
      ];

      expect(titles(sortRecipes(recipes))).toStrictEqual([
        "keitto",
        "Makaroni",
        "Pizza",
      ]);
    });

    test("puts ä and ö after z", () => {
      const recipes = [
        recipe({ title: "Öljy" }),
        recipe({ title: "Äidin lihapullat" }),
        recipe({ title: "Zucchini" }),
        recipe({ title: "Aamupuuro" }),
      ];

      expect(titles(sortRecipes(recipes))).toStrictEqual([
        "Aamupuuro",
        "Zucchini",
        "Äidin lihapullat",
        "Öljy",
      ]);
    });

    test("keeps the order of recipes with the same title", () => {
      const first = recipe({ title: "Pasta", sourceName: "ensimmäinen" });
      const second = recipe({ title: "Pasta", sourceName: "toinen" });

      expect(sortRecipes([first, second])).toStrictEqual([first, second]);
    });

    test("an unknown order falls back to the title", () => {
      const recipes = [recipe({ title: "B" }), recipe({ title: "A" })];

      expect(titles(sortRecipes(recipes, "nonsense"))).toStrictEqual([
        "A",
        "B",
      ]);
    });
  });

  describe("by when it was last cooked", () => {
    const never1 = recipe({ title: "Banaanikakku" });
    const never2 = recipe({ title: "Aamupuuro" });
    const cookedInJanuary = recipe({
      title: "Pasta",
      lastCookedAt: "2026-01-10T12:00:00.000Z",
    });
    const cookedInNovember = recipe({
      title: "Keitto",
      lastCookedAt: "2026-11-01T12:00:00.000Z",
    });

    test("puts never cooked recipes first, then the one cooked longest ago", () => {
      const sorted = sortRecipes(
        [cookedInNovember, never1, cookedInJanuary, never2],
        "lastCooked",
      );

      expect(titles(sorted)).toStrictEqual([
        "Aamupuuro",
        "Banaanikakku",
        "Pasta",
        "Keitto",
      ]);
    });

    test("sorts recipes cooked on the same day by title", () => {
      const a = recipe({
        title: "B",
        lastCookedAt: "2026-05-01T12:00:00.000Z",
      });
      const b = recipe({
        title: "A",
        lastCookedAt: "2026-05-01T12:00:00.000Z",
      });

      expect(titles(sortRecipes([a, b], "lastCooked"))).toStrictEqual([
        "A",
        "B",
      ]);
    });
  });

  describe("purity", () => {
    test("returns a new list and does not change the old one", () => {
      const recipes = Object.freeze([
        recipe({ title: "B" }),
        recipe({ title: "A" }),
      ]);

      const result = sortRecipes(recipes);

      expect(result).not.toBe(recipes);
      expect(titles(recipes)).toStrictEqual(["B", "A"]);
    });
  });
});

describe("findRecipes", () => {
  const pasta = recipe({
    title: "Pasta carbonara",
    tags: ["pasta", "nopea"],
    ingredients: [{ name: "pekonia" }],
  });
  const lasagne = recipe({
    title: "Lasagne",
    tags: ["pasta", "uuni"],
    ingredients: [{ name: "jauhelihaa" }],
    lastCookedAt: "2026-02-01T12:00:00.000Z",
  });
  const keitto = recipe({
    title: "Kalakeitto",
    tags: ["keitto"],
    lastCookedAt: "2026-09-01T12:00:00.000Z",
  });
  const all = Object.freeze([pasta, lasagne, keitto]);

  test("with no options, gives every recipe in alphabetical order", () => {
    expect(titles(findRecipes(all))).toStrictEqual([
      "Kalakeitto",
      "Lasagne",
      "Pasta carbonara",
    ]);
  });

  test("filters by a search", () => {
    expect(titles(findRecipes(all, { query: "pekonia" }))).toStrictEqual([
      "Pasta carbonara",
    ]);
  });

  test("filters by tags", () => {
    expect(titles(findRecipes(all, { tags: ["pasta"] }))).toStrictEqual([
      "Lasagne",
      "Pasta carbonara",
    ]);
  });

  test("a search and tags together both have to match", () => {
    expect(
      titles(findRecipes(all, { query: "jauhelihaa", tags: ["pasta"] })),
    ).toStrictEqual(["Lasagne"]);
    expect(
      titles(findRecipes(all, { query: "kala", tags: ["pasta"] })),
    ).toStrictEqual([]);
  });

  test("uses the order that is asked for", () => {
    expect(titles(findRecipes(all, { sort: "lastCooked" }))).toStrictEqual([
      "Pasta carbonara",
      "Lasagne",
      "Kalakeitto",
    ]);
  });

  test("gives an empty list when nothing matches", () => {
    expect(findRecipes(all, { query: "sushi" })).toStrictEqual([]);
  });

  test("does not change the list it is given", () => {
    findRecipes(all, { query: "pasta", sort: "lastCooked" });

    expect(titles(all)).toStrictEqual([
      "Pasta carbonara",
      "Lasagne",
      "Kalakeitto",
    ]);
  });
});
