import { beforeEach, describe, expect, test } from "vitest";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Route, Routes, useLocation } from "react-router";
import { RecipeListPage } from "../../src/pages/RecipeListPage";
import { RecipesProvider } from "../../src/context/RecipesProvider";
import { createRecipe } from "../../src/utils/recipe";
import { saveRecipes } from "../../src/utils/storage";
import { strings } from "../../src/strings";

// Strings these tests expect to exist in strings.js:
//   strings.list.search, .noResults, .clearFilters, .filterByTag
//   strings.list.resultCount(count)
//
// The tag buttons read "#pasta (2)": the tag, and how many recipes have it.
// Together with the text box, the buttons are the way to filter the list.
// There is ONE clear filters button, shown whenever any filter is active.

beforeEach(() => {
  localStorage.clear();
});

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
const allRecipes = () => [pasta(), lasagne(), keitto()];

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

const tagGroup = () =>
  screen.getByRole("group", { name: strings.list.filterByTag });
const queryTagGroup = () =>
  screen.queryByRole("group", { name: strings.list.filterByTag });
const tagButton = (tag, count) =>
  screen.getByRole("button", { name: `#${tag} (${count})` });
const queryTagButton = (tag, count) =>
  screen.queryByRole("button", { name: `#${tag} (${count})` });
const searchBox = () =>
  screen.getByRole("searchbox", { name: strings.list.search });
const clearButton = () =>
  screen.getByRole("button", { name: strings.list.clearFilters });
const queryClearButton = () =>
  screen.queryByRole("button", { name: strings.list.clearFilters });
const address = () => screen.getByTestId("address");
const cardTitles = () =>
  screen
    .queryAllByRole("heading", { level: 2 })
    .map((heading) => heading.textContent);
const isPressed = (button) => button.getAttribute("aria-pressed") === "true";

describe("RecipeListPage: tag filter", () => {
  describe("the tag buttons", () => {
    test("there is one button per tag, with its count, in Finnish alphabetical order", () => {
      renderList(allRecipes());

      const buttons = within(tagGroup()).getAllByRole("button");

      expect(buttons.map((button) => button.textContent)).toStrictEqual([
        "#keitto (1)",
        "#nopea (1)",
        "#pasta (2)",
        "#uuni (1)",
      ]);
    });

    test("none of them is pressed at the start", () => {
      renderList(allRecipes());

      within(tagGroup())
        .getAllByRole("button")
        .forEach((button) => expect(isPressed(button)).toBe(false));
    });

    test("the group is left out when no recipe has tags", () => {
      renderList([createRecipe({ title: "Pannukakku" })]);

      expect(queryTagGroup()).not.toBeInTheDocument();
    });

    test("the group is left out when there are no recipes at all", () => {
      renderList([]);

      expect(queryTagGroup()).not.toBeInTheDocument();
    });
  });

  describe("pressing a tag", () => {
    test("narrows the list and shows the button as pressed", async () => {
      const { user } = renderList(allRecipes());

      await user.click(tagButton("pasta", 2));

      expect(cardTitles()).toStrictEqual(["Lasagne", "Pasta carbonara"]);
      expect(isPressed(tagButton("pasta", 2))).toBe(true);
    });

    test("pressing it again brings the other recipes back", async () => {
      const { user } = renderList(allRecipes());

      await user.click(tagButton("pasta", 2));
      await user.click(tagButton("pasta", 2));

      expect(cardTitles()).toHaveLength(3);
      expect(isPressed(tagButton("pasta", 2))).toBe(false);
    });

    test("two tags narrow the list more, because a recipe needs both", async () => {
      const { user } = renderList(allRecipes());

      await user.click(tagButton("pasta", 2));
      await user.click(tagButton("uuni", 1));

      expect(cardTitles()).toStrictEqual(["Lasagne"]);
    });

    test("tags that never appear together give the no results message", async () => {
      const { user } = renderList(allRecipes());

      await user.click(tagButton("keitto", 1));
      await user.click(tagButton("pasta", 2));

      expect(screen.getByText(strings.list.noResults)).toBeInTheDocument();
      expect(cardTitles()).toStrictEqual([]);
    });

    test("the count text follows the tags", async () => {
      const { user } = renderList(allRecipes());

      await user.click(tagButton("pasta", 2));

      expect(screen.getByText(strings.list.resultCount(2))).toBeInTheDocument();
    });

    test("the numbers on the buttons do not change while filtering", async () => {
      const { user } = renderList(allRecipes());

      await user.click(tagButton("uuni", 1));

      expect(tagButton("pasta", 2)).toBeInTheDocument();
      expect(tagButton("keitto", 1)).toBeInTheDocument();
    });
  });

  describe("the web address", () => {
    test("pressing a tag writes it to the address", async () => {
      const { user } = renderList(allRecipes());

      await user.click(tagButton("pasta", 2));

      expect(address()).toHaveTextContent("?tags=pasta");
    });

    test("several tags are written as repeated parameters", async () => {
      const { user } = renderList(allRecipes());

      await user.click(tagButton("pasta", 2));
      await user.click(tagButton("uuni", 1));

      expect(address()).toHaveTextContent("?tags=pasta&tags=uuni");
    });

    test("pressing a tag again removes only that tag", async () => {
      const { user } = renderList(allRecipes());

      await user.click(tagButton("pasta", 2));
      await user.click(tagButton("uuni", 1));
      await user.click(tagButton("pasta", 2));

      expect(address()).toHaveTextContent("?tags=uuni");
    });

    test("removing the last tag leaves nothing in the address", async () => {
      const { user } = renderList(allRecipes());

      await user.click(tagButton("pasta", 2));
      await user.click(tagButton("pasta", 2));

      expect(address()).toBeEmptyDOMElement();
    });

    test("starts from one tag in the address", () => {
      renderList(allRecipes(), "/?tags=pasta");

      expect(isPressed(tagButton("pasta", 2))).toBe(true);
      expect(cardTitles()).toStrictEqual(["Lasagne", "Pasta carbonara"]);
    });

    test("starts from several tags in the address", () => {
      renderList(allRecipes(), "/?tags=pasta&tags=uuni");

      expect(isPressed(tagButton("pasta", 2))).toBe(true);
      expect(isPressed(tagButton("uuni", 1))).toBe(true);
      expect(cardTitles()).toStrictEqual(["Lasagne"]);
    });

    test("pressing a tag keeps the search in the address", async () => {
      const { user } = renderList(allRecipes(), "/?q=a");

      await user.click(tagButton("pasta", 2));

      expect(address()).toHaveTextContent("?q=a&tags=pasta");
    });

    test("typing in the search box keeps the tags in the address", async () => {
      const { user } = renderList(allRecipes(), "/?tags=pasta");

      await user.type(searchBox(), "b");

      expect(address()).toHaveTextContent("?tags=pasta&q=b");
    });
  });

  describe("a search and tags together", () => {
    test("both have to match", async () => {
      const { user } = renderList(allRecipes(), "/?tags=pasta");

      await user.type(searchBox(), "pekonia");

      expect(cardTitles()).toStrictEqual(["Pasta carbonara"]);
    });
  });

  describe("a selected tag that no recipe has", () => {
    test("still gets a pressed button with the count 0", () => {
      renderList(allRecipes(), "/?tags=sushi");

      expect(isPressed(tagButton("sushi", 0))).toBe(true);
      expect(screen.getByText(strings.list.noResults)).toBeInTheDocument();
    });

    test("can be pressed again to remove it", async () => {
      const { user } = renderList(allRecipes(), "/?tags=sushi");

      await user.click(tagButton("sushi", 0));

      expect(queryTagButton("sushi", 0)).not.toBeInTheDocument();
      expect(cardTitles()).toHaveLength(3);
      expect(address()).toBeEmptyDOMElement();
    });
  });

  describe("clearing the filters", () => {
    test("the button is not shown when no filter is active", () => {
      renderList(allRecipes());

      expect(queryClearButton()).not.toBeInTheDocument();
    });

    test("the button is shown when a tag is pressed", async () => {
      const { user } = renderList(allRecipes());

      await user.click(tagButton("pasta", 2));

      expect(clearButton()).toBeInTheDocument();
    });

    test("the button is shown when there is a search", async () => {
      const { user } = renderList(allRecipes());

      await user.type(searchBox(), "pasta");

      expect(clearButton()).toBeInTheDocument();
    });

    test("clears the tags", async () => {
      const { user } = renderList(allRecipes());
      await user.click(tagButton("pasta", 2));

      await user.click(clearButton());

      expect(isPressed(tagButton("pasta", 2))).toBe(false);
      expect(cardTitles()).toHaveLength(3);
      expect(address()).toBeEmptyDOMElement();
    });

    test("clears the search text and the tags together", async () => {
      const { user } = renderList(allRecipes(), "/?q=pasta&tags=uuni");
      expect(cardTitles()).toStrictEqual(["Lasagne"]);

      await user.click(clearButton());

      expect(searchBox()).toHaveValue("");
      expect(isPressed(tagButton("uuni", 1))).toBe(false);
      expect(cardTitles()).toHaveLength(3);
      expect(address()).toBeEmptyDOMElement();
      expect(queryClearButton()).not.toBeInTheDocument();
    });

    test("the same button gets you out of a no results state", async () => {
      const { user } = renderList(allRecipes());
      await user.click(tagButton("keitto", 1));
      await user.click(tagButton("pasta", 2));
      expect(screen.getByText(strings.list.noResults)).toBeInTheDocument();

      await user.click(clearButton());

      expect(cardTitles()).toHaveLength(3);
      expect(
        screen.queryByText(strings.list.noResults),
      ).not.toBeInTheDocument();
    });
  });
});
