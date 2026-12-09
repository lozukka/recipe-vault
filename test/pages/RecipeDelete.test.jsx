import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Route, Routes } from "react-router";
import { RecipeDetailPage } from "../../src/pages/RecipeDetailPage";
import { RecipeListPage } from "../../src/pages/RecipeListPage";
import { RecipesProvider } from "../../src/context/RecipesProvider";
import { createRecipe } from "../../src/utils/recipe";
import { loadRecipes, saveRecipes } from "../../src/utils/storage";
import { strings } from "../../src/strings";

// Strings these tests expect to exist in strings.js:
//   strings.detail.delete                 "Poista resepti"
//   strings.detail.confirmDelete(title)   the question shown in window.confirm
//   strings.list.title, strings.list.empty

beforeEach(() => {
  localStorage.clear();
});

afterEach(() => {
  vi.restoreAllMocks();
});

// jsdom does not implement window.confirm, so every test replaces it with a
// fake that answers yes (true) or no (false) and remembers how it was called.
const answerConfirmWith = (answer) =>
  vi.spyOn(window, "confirm").mockReturnValue(answer);

// Saves the recipes first (the provider reads storage on startup), then opens
// the page of the first one. The list is a second route, so we can see where
// the page goes after a delete.
const renderDetail = (recipes) => {
  saveRecipes(recipes);
  const user = userEvent.setup();

  render(
    <MemoryRouter initialEntries={[`/recipes/${recipes[0].id}`]}>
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

const deleteButton = () =>
  screen.getByRole("button", { name: strings.detail.delete });

const listHeading = () =>
  screen.queryByRole("heading", { level: 1, name: strings.list.title });

const pasta = () => createRecipe({ title: "Pasta" });
const soup = () => createRecipe({ title: "Keitto" });

describe("deleting a recipe", () => {
  describe("the delete button", () => {
    test("is on the recipe's page", () => {
      renderDetail([pasta()]);

      expect(deleteButton()).toBeInTheDocument();
    });

    test("asks for confirmation, with the recipe's title in the question", async () => {
      const confirm = answerConfirmWith(false);
      const { user } = renderDetail([pasta()]);

      await user.click(deleteButton());

      expect(confirm).toHaveBeenCalledTimes(1);
      expect(confirm).toHaveBeenCalledWith(
        strings.detail.confirmDelete("Pasta"),
      );
    });

    test("does nothing until it is clicked", () => {
      const confirm = answerConfirmWith(true);
      renderDetail([pasta()]);

      expect(confirm).not.toHaveBeenCalled();
    });
  });

  describe("when the person confirms", () => {
    test("the recipe is removed from storage", async () => {
      answerConfirmWith(true);
      const recipe = pasta();
      const { user } = renderDetail([recipe]);

      await user.click(deleteButton());

      await waitFor(() => expect(loadRecipes()).toStrictEqual([]));
    });

    test("goes to the list", async () => {
      answerConfirmWith(true);
      const { user } = renderDetail([pasta(), soup()]);

      await user.click(deleteButton());

      expect(
        await screen.findByRole("heading", {
          level: 1,
          name: strings.list.title,
        }),
      ).toBeInTheDocument();
    });

    test("the other recipes are kept, and the deleted one is gone from the list", async () => {
      answerConfirmWith(true);
      const other = soup();
      const { user } = renderDetail([pasta(), other]);

      await user.click(deleteButton());
      await screen.findByRole("heading", {
        level: 1,
        name: strings.list.title,
      });

      expect(screen.getByText("Keitto")).toBeInTheDocument();
      expect(screen.queryByText("Pasta")).not.toBeInTheDocument();
      await waitFor(() => expect(loadRecipes()).toStrictEqual([other]));
    });

    test("deleting the last recipe leaves the empty list", async () => {
      answerConfirmWith(true);
      const { user } = renderDetail([pasta()]);

      await user.click(deleteButton());

      expect(await screen.findByText(strings.list.empty)).toBeInTheDocument();
    });
  });

  describe("when the person cancels", () => {
    test("the recipe is kept in storage", async () => {
      answerConfirmWith(false);
      const recipe = pasta();
      const { user } = renderDetail([recipe]);

      await user.click(deleteButton());

      expect(loadRecipes()).toStrictEqual([recipe]);
    });

    test("stays on the recipe's page", async () => {
      answerConfirmWith(false);
      const { user } = renderDetail([pasta()]);

      await user.click(deleteButton());

      expect(
        screen.getByRole("heading", { level: 1, name: "Pasta" }),
      ).toBeInTheDocument();
      expect(listHeading()).not.toBeInTheDocument();
    });
  });
});
