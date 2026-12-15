import { beforeEach, describe, expect, test } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Route, Routes } from "react-router";
import { RecipeListPage } from "../../src/pages/RecipeListPage";
import { RecipeDetailPage } from "../../src/pages/RecipeDetailPage";
import { RecipesProvider } from "../../src/context/RecipesProvider";
import { createRecipe } from "../../src/utils/recipe";
import { saveRecipes } from "../../src/utils/storage";
import { strings } from "../../src/strings";

// Strings these tests expect to exist in strings.js:
//   strings.common.backToList, strings.list.title, strings.list.search
//
// When a recipe is opened from the list, the card's link carries the list's
// search (the ?q=...&tags=... part) as navigation state, and the back link on
// the recipe's page uses it. A recipe opened directly has no such state, so
// its back link goes to the plain list.

beforeEach(() => {
  localStorage.clear();
});

const pasta = () =>
  createRecipe({ title: "Pasta carbonara", tags: ["pasta", "nopea"] });
const lasagne = () =>
  createRecipe({ title: "Lasagne", tags: ["pasta", "uuni"] });
const keitto = () => createRecipe({ title: "Kalakeitto", tags: ["keitto"] });

// Both pages are in the same router, so a card can really be clicked and the
// recipe's page really opened. `entry` is the first address, or an object
// with pathname, search and state.
const renderApp = (recipes, entry = "/") => {
  saveRecipes(recipes);
  const user = userEvent.setup();

  render(
    <MemoryRouter initialEntries={[entry]}>
      <RecipesProvider>
        <Routes>
          <Route path="/" element={<RecipeListPage />} />
          <Route path="/recipes/:id" element={<RecipeDetailPage />} />
        </Routes>
      </RecipesProvider>
    </MemoryRouter>,
  );

  return { user };
};

const backLink = () =>
  screen.getByRole("link", { name: strings.common.backToList });
const openRecipe = (user, title) =>
  user.click(screen.getByRole("link", { name: new RegExp(title) }));

describe("the back link on a recipe's page", () => {
  describe("opened from the list", () => {
    test("goes back to the list with the search that was active", async () => {
      const { user } = renderApp([pasta(), lasagne(), keitto()], "/?q=pasta");

      await openRecipe(user, "Pasta carbonara");

      expect(backLink()).toHaveAttribute("href", "/?q=pasta");
    });

    test("keeps the tags and the sort as well", async () => {
      const { user } = renderApp(
        [pasta(), lasagne(), keitto()],
        "/?q=pasta&tags=uuni&sort=lastCooked",
      );

      await openRecipe(user, "Lasagne");

      expect(backLink()).toHaveAttribute(
        "href",
        "/?q=pasta&tags=uuni&sort=lastCooked",
      );
    });

    test("goes to the plain list when the list had no filters", async () => {
      const { user } = renderApp([pasta(), keitto()]);

      await openRecipe(user, "Kalakeitto");

      expect(backLink()).toHaveAttribute("href", "/");
    });

    test("following it shows the same filtered list again", async () => {
      const { user } = renderApp([pasta(), lasagne(), keitto()], "/?q=pasta");
      await openRecipe(user, "Pasta carbonara");

      await user.click(backLink());

      expect(
        await screen.findByRole("heading", {
          level: 1,
          name: strings.list.title,
        }),
      ).toBeInTheDocument();
      expect(
        screen.getByRole("searchbox", { name: strings.list.search }),
      ).toHaveValue("pasta");
      expect(
        screen
          .queryAllByRole("heading", { level: 2 })
          .map((heading) => heading.textContent),
      ).toStrictEqual(["Lasagne", "Pasta carbonara"]);
    });
  });

  describe("opened in other ways", () => {
    test("a recipe opened directly gets a link to the plain list", () => {
      const recipe = pasta();
      renderApp([recipe], `/recipes/${recipe.id}`);

      expect(backLink()).toHaveAttribute("href", "/");
    });

    test("uses the search from the navigation state when there is one", () => {
      const recipe = keitto();
      renderApp([recipe], {
        pathname: `/recipes/${recipe.id}`,
        state: { listSearch: "?tags=keitto" },
      });

      expect(backLink()).toHaveAttribute("href", "/?tags=keitto");
    });

    test("the not found page still links to the plain list", () => {
      renderApp([pasta()], "/recipes/does-not-exist");

      expect(backLink()).toHaveAttribute("href", "/");
    });
  });
});
