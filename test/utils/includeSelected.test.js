import { describe, expect, test } from "vitest";
import { includeSelected } from "../../src/utils/search";

// includeSelected(tags, selected) makes sure that every selected tag has a
// button, even when no recipe has that tag any more (for example when the
// address says ?tags=sushi, or the last recipe with the tag was deleted).
// Without a button, the person could not unselect it.

const tags = Object.freeze([
  Object.freeze({ tag: "keitto", count: 1 }),
  Object.freeze({ tag: "pasta", count: 2 }),
  Object.freeze({ tag: "uuni", count: 1 }),
]);

describe("includeSelected", () => {
  test("leaves the list as it is when nothing is selected", () => {
    expect(includeSelected(tags, [])).toStrictEqual(tags);
  });

  test("leaves the list as it is when the selected tags already exist", () => {
    expect(includeSelected(tags, ["pasta", "uuni"])).toStrictEqual(tags);
  });

  test("keeps the real counts of tags that exist", () => {
    const result = includeSelected(tags, ["pasta"]);

    expect(result.find((item) => item.tag === "pasta").count).toBe(2);
  });

  test("adds a selected tag that no recipe has, with the count 0", () => {
    expect(includeSelected(tags, ["sushi"])).toStrictEqual([
      { tag: "keitto", count: 1 },
      { tag: "pasta", count: 2 },
      { tag: "sushi", count: 0 },
      { tag: "uuni", count: 1 },
    ]);
  });

  test("adds several missing tags", () => {
    const result = includeSelected(tags, ["sushi", "pizza"]);

    expect(result.map((item) => item.tag)).toStrictEqual([
      "keitto",
      "pasta",
      "pizza",
      "sushi",
      "uuni",
    ]);
  });

  test("adds a missing tag only once, even if it is selected twice", () => {
    const result = includeSelected(tags, ["sushi", "sushi"]);

    expect(result.filter((item) => item.tag === "sushi")).toHaveLength(1);
  });

  test("works when there are no tags at all", () => {
    expect(includeSelected([], ["sushi"])).toStrictEqual([
      { tag: "sushi", count: 0 },
    ]);
  });

  test("keeps the Finnish alphabetical order, so ä and ö come after z", () => {
    const result = includeSelected(
      [
        { tag: "arkiruoka", count: 1 },
        { tag: "ääkkönen", count: 1 },
      ],
      ["zucchini"],
    );

    expect(result.map((item) => item.tag)).toStrictEqual([
      "arkiruoka",
      "zucchini",
      "ääkkönen",
    ]);
  });

  test("does not change the list it is given", () => {
    includeSelected(tags, ["sushi"]);

    expect(tags).toHaveLength(3);
  });
});
