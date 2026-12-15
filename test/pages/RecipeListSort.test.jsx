import { beforeEach, describe, expect, test } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Route, Routes, useLocation } from "react-router";
import { RecipeListPage } from "../../src/pages/RecipeListPage";
import { RecipesProvider } from "../../src/context/RecipesProvider";
import { createRecipe } from "../../src/utils/recipe";
import { saveRecipes } from "../../src/utils/storage";
import { strings } from "../../src/strings";

// Strings these tests expect to exist in strings.js:
//   strings.list.sortByLastCooked  ("Unohtuneet reseptit")
//   strings.list.search, .clearFilters
//
// The list is sorted alphabetically. When the checkbox is on, it is sorted by
// last cooked instead: never cooked recipes first (alphabetically among
// themselves), then the one cooked longest ago. The choice is the address
// parameter sort=lastCooked. Sorting is not a filter, so clearing the filters
// does not change it.

beforeEach(() => {
  localStorage.clear();
});

const pasta = () =>
  createRecipe({
    title: "Pasta carbonara",
    tags: ["pasta", "nopea"],
    ingredients: [{ name: "pekonia" }],
    // never cooked
  });
const lasagne = () =>
  createRecipe({
    title: "Lasagne",
    tags: ["pasta", "uuni"],
    lastCookedAt: "2026-02-01T12:00:00.000Z",
  });
const keitto = () =>
  createRecipe({
    title: "Kalakeitto",
    tags: ["keitto"],
    lastCookedAt: "2026-09-01T12:00:00.000Z",
  });
const allRecipes = () => [pasta(), lasagne(), keitto()];

// alphabetical:   Kalakeitto, Lasagne, Pasta carbonara
// by last cooked: Pasta carbonara (never), Lasagne (February), Kalakeitto (September)
const ALPHABETICAL = ["Kalakeitto", "Lasagne", "Pasta carbonara"];
const BY_LAST_COOKED = ["Pasta carbonara", "Lasagne", "Kalakeitto"];

function LocationProbe() {
  const location = useLocation();
  return <p data-testid="address">{location.search}</p>;
}

const renderList = (recipes, startAddress = "/") => {
  saveRecipes(recipes);
  const user = userEvent.setup();

  render(
    <MemoryRouter initialEntries={[startAddress]}>
      <RecipesProvider>
        <Routes>
          <Route
            path="/"
            element={
              <>
                <RecipeListPage />
                <LocationProbe />
              </>
            }
          />
        </Routes>
      </RecipesProvider>
    </MemoryRouter>,
  );

  return { user };
};

const sortCheckbox = () =>
  screen.getByRole("checkbox", { name: strings.list.sortByLastCooked });
const searchBox = () =>
  screen.getByRole("searchbox", { name: strings.list.search });
const tagButton = (tag, count) =>
  screen.getByRole("button", { name: `#${tag} (${count})` });
const clearButton = () =>
  screen.getByRole("button", { name: strings.list.clearFilters });
const queryClearButton = () =>
  screen.queryByRole("button", { name: strings.list.clearFilters });
const address = () => screen.getByTestId("address");
const cardTitles = () =>
  screen
    .queryAllByRole("heading", { level: 2 })
    .map((heading) => heading.textContent);

describe("RecipeListPage: sort by last cooked", () => {
  describe("the checkbox", () => {
    test("is shown, unchecked, and the list is alphabetical", () => {
      renderList(allRecipes());

      expect(sortCheckbox()).not.toBeChecked();
      expect(cardTitles()).toStrictEqual(ALPHABETICAL);
    });

    test("is not shown when there are no recipes at all", () => {
      renderList([]);

      expect(screen.queryByRole("checkbox")).not.toBeInTheDocument();
    });
  });

  describe("switching it on and off", () => {
    test("checking it sorts by last cooked", async () => {
      const { user } = renderList(allRecipes());

      await user.click(sortCheckbox());

      expect(sortCheckbox()).toBeChecked();
      expect(cardTitles()).toStrictEqual(BY_LAST_COOKED);
    });

    test("unchecking it goes back to alphabetical", async () => {
      const { user } = renderList(allRecipes());

      await user.click(sortCheckbox());
      await user.click(sortCheckbox());

      expect(sortCheckbox()).not.toBeChecked();
      expect(cardTitles()).toStrictEqual(ALPHABETICAL);
    });

    test("recipes that were never cooked stay in alphabetical order among themselves", async () => {
      const { user } = renderList([
        ...allRecipes(),
        createRecipe({ title: "Aamupuuro" }),
      ]);

      await user.click(sortCheckbox());

      expect(cardTitles()).toStrictEqual([
        "Aamupuuro",
        "Pasta carbonara",
        "Lasagne",
        "Kalakeitto",
      ]);
    });
  });

  describe("the web address", () => {
    test("checking it writes sort=lastCooked to the address", async () => {
      const { user } = renderList(allRecipes());

      await user.click(sortCheckbox());

      expect(address()).toHaveTextContent("?sort=lastCooked");
    });

    test("unchecking it leaves nothing in the address", async () => {
      const { user } = renderList(allRecipes());

      await user.click(sortCheckbox());
      await user.click(sortCheckbox());

      expect(address()).toBeEmptyDOMElement();
    });

    test("starts from the address", () => {
      renderList(allRecipes(), "/?sort=lastCooked");

      expect(sortCheckbox()).toBeChecked();
      expect(cardTitles()).toStrictEqual(BY_LAST_COOKED);
    });

    test("an unknown value in the address means it is off", () => {
      renderList(allRecipes(), "/?sort=nonsense");

      expect(sortCheckbox()).not.toBeChecked();
      expect(cardTitles()).toStrictEqual(ALPHABETICAL);
    });

    test("checking it keeps the search and the tags in the address", async () => {
      const { user } = renderList(allRecipes(), "/?q=a&tags=pasta");

      await user.click(sortCheckbox());

      expect(address()).toHaveTextContent("?q=a&tags=pasta&sort=lastCooked");
    });

    test("pressing a tag keeps the sort in the address", async () => {
      const { user } = renderList(allRecipes(), "/?sort=lastCooked");

      await user.click(tagButton("pasta", 2));

      expect(address()).toHaveTextContent("?sort=lastCooked&tags=pasta");
    });

    test("typing in the search box keeps the sort in the address", async () => {
      const { user } = renderList(allRecipes(), "/?sort=lastCooked");

      await user.type(searchBox(), "b");

      expect(address()).toHaveTextContent("?sort=lastCooked&q=b");
    });
  });

  describe("together with the filters", () => {
    test("the filtered recipes are sorted by last cooked", () => {
      renderList(allRecipes(), "/?tags=pasta&sort=lastCooked");

      expect(cardTitles()).toStrictEqual(["Pasta carbonara", "Lasagne"]);
    });

    test("clearing the filters does not change the sort", async () => {
      const { user } = renderList(allRecipes(), "/?tags=pasta&sort=lastCooked");

      await user.click(clearButton());

      expect(sortCheckbox()).toBeChecked();
      expect(cardTitles()).toStrictEqual(BY_LAST_COOKED);
      expect(address()).toHaveTextContent("?sort=lastCooked");
    });

    test("the clear button is not shown when only the sort is on", () => {
      renderList(allRecipes(), "/?sort=lastCooked");

      expect(queryClearButton()).not.toBeInTheDocument();
    });
  });
});
