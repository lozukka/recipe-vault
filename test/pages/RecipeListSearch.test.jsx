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
//   strings.list.title, .empty, .search, .noResults, .clearFilters
//   strings.list.resultCount(count)   "1 resepti" / "3 reseptiä"

beforeEach(() => {
  localStorage.clear();
});

// The recipes are saved in an order that is NOT alphabetical on purpose,
// so the tests can see that the list is sorted.
const pasta = () =>
  createRecipe({
    title: "Pasta carbonara",
    tags: ["pasta", "nopea"],
    ingredients: [{ name: "pekonia" }],
  });
const lasagne = () =>
  createRecipe({
    title: "Lasagne",
    tags: ["pasta", "uuni"],
    ingredients: [{ name: "jauhelihaa" }],
  });
const keitto = () =>
  createRecipe({
    title: "Kalakeitto",
    tags: ["keitto"],
    ingredients: [{ name: "lohta" }],
  });

// Shows the current address, so the tests can check what typing writes to it.
function LocationProbe() {
  const location = useLocation();
  return <p data-testid="address">{location.search}</p>;
}

// Saves the recipes first (the provider reads storage on startup),
// then opens the list page at the given address.
const renderList = (recipes, address = "/") => {
  saveRecipes(recipes);
  const user = userEvent.setup();

  render(
    <MemoryRouter initialEntries={[address]}>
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

const searchBox = () =>
  screen.getByRole("searchbox", { name: strings.list.search });

// The recipe cards have an <h2> each, so the titles are easy to read in order.
const cardTitles = () =>
  screen
    .queryAllByRole("heading", { level: 2 })
    .map((heading) => heading.textContent);

const address = () => screen.getByTestId("address");

const clearButton = () =>
  screen.getByRole("button", { name: strings.list.clearFilters });

describe("RecipeListPage: search", () => {
  describe("the search box", () => {
    test("is shown when there are recipes, with a label and a search landmark", () => {
      renderList([pasta()]);

      expect(searchBox()).toBeInTheDocument();
      expect(screen.getByRole("search")).toBeInTheDocument();
    });

    test("is not shown when there are no recipes at all", () => {
      renderList([]);

      expect(screen.getByText(strings.list.empty)).toBeInTheDocument();
      expect(screen.queryByRole("searchbox")).not.toBeInTheDocument();
      expect(
        screen.queryByText(strings.list.resultCount(0)),
      ).not.toBeInTheDocument();
    });
  });

  describe("without a search", () => {
    test("shows every recipe in alphabetical order", () => {
      renderList([pasta(), lasagne(), keitto()]);

      expect(cardTitles()).toStrictEqual([
        "Kalakeitto",
        "Lasagne",
        "Pasta carbonara",
      ]);
    });

    test("shows how many recipes there are, in a live region", () => {
      renderList([pasta(), lasagne(), keitto()]);

      expect(screen.getByText(strings.list.resultCount(3))).toHaveAttribute(
        "aria-live",
        "polite",
      );
    });
  });

  describe("typing", () => {
    test.each([
      ["a title", "lasagne", ["Lasagne"]],
      ["an ingredient", "pekonia", ["Pasta carbonara"]],
      ["a tag", "uuni", ["Lasagne"]],
      ["capital letters", "KALAKEITTO", ["Kalakeitto"]],
      ["several words", "pasta pekonia", ["Pasta carbonara"]],
      ["part of a word", "keit", ["Kalakeitto"]],
    ])("narrows the list by %s", async (_label, text, expected) => {
      const { user } = renderList([pasta(), lasagne(), keitto()]);

      await user.type(searchBox(), text);

      expect(cardTitles()).toStrictEqual(expected);
    });

    test.each([
      ["pasta", 2],
      ["lasagne", 1],
    ])("the count follows the search: %j gives %i", async (text, count) => {
      const { user } = renderList([pasta(), lasagne(), keitto()]);

      await user.type(searchBox(), text);

      expect(
        screen.getByText(strings.list.resultCount(count)),
      ).toBeInTheDocument();
    });

    test("deleting the text brings the other recipes back", async () => {
      const { user } = renderList([pasta(), lasagne(), keitto()]);

      await user.type(searchBox(), "lasagne");
      expect(cardTitles()).toHaveLength(1);

      await user.clear(searchBox());

      expect(cardTitles()).toHaveLength(3);
    });

    test("keeps every character when typing fast", async () => {
      const { user } = renderList([pasta()]);

      await user.type(searchBox(), "kana pasta");

      expect(searchBox()).toHaveValue("kana pasta");
    });

    test("pressing Enter does not change anything", async () => {
      const { user } = renderList([pasta(), lasagne()]);

      await user.type(searchBox(), "lasagne{Enter}");

      expect(searchBox()).toHaveValue("lasagne");
      expect(cardTitles()).toStrictEqual(["Lasagne"]);
    });
  });

  describe("when nothing matches", () => {
    test("shows a no results message and a clear button, not the empty message", async () => {
      const { user } = renderList([pasta(), lasagne()]);

      await user.type(searchBox(), "sushi");

      expect(screen.getByText(strings.list.noResults)).toBeInTheDocument();
      expect(clearButton()).toBeInTheDocument();
      expect(screen.queryByText(strings.list.empty)).not.toBeInTheDocument();
      expect(cardTitles()).toStrictEqual([]);
    });

    test("the clear button brings back the list, empties the box and cleans the address", async () => {
      const { user } = renderList([pasta(), lasagne()]);
      await user.type(searchBox(), "sushi");

      await user.click(clearButton());

      expect(cardTitles()).toStrictEqual(["Lasagne", "Pasta carbonara"]);
      expect(searchBox()).toHaveValue("");
      expect(address()).toBeEmptyDOMElement();
      expect(
        screen.queryByText(strings.list.noResults),
      ).not.toBeInTheDocument();
    });
  });

  describe("the web address", () => {
    test("starts from the search in the address", () => {
      renderList([pasta(), lasagne(), keitto()], "/?q=lasagne");

      expect(searchBox()).toHaveValue("lasagne");
      expect(cardTitles()).toStrictEqual(["Lasagne"]);
    });

    test("typing writes the search to the address", async () => {
      const { user } = renderList([pasta(), lasagne()]);

      await user.type(searchBox(), "pasta");

      expect(address()).toHaveTextContent("?q=pasta");
    });

    test("a search with several words is written to the address", async () => {
      const { user } = renderList([pasta(), lasagne()]);

      await user.type(searchBox(), "kana pasta");

      expect(address()).toHaveTextContent("?q=kana+pasta");
    });

    test("an empty search leaves nothing in the address", async () => {
      const { user } = renderList([pasta(), lasagne()]);

      await user.type(searchBox(), "a");
      await user.clear(searchBox());

      expect(address()).toBeEmptyDOMElement();
    });

    test("keeps the other parameters in the address", async () => {
      const { user } = renderList([pasta(), lasagne()], "/?q=a&tags=pasta");

      await user.type(searchBox(), "b");

      expect(address()).toHaveTextContent("?q=ab&tags=pasta");
    });
  });
});
