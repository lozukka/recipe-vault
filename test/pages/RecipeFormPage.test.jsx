import { beforeEach, describe, expect, test } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Route, Routes } from "react-router";
import { RecipeFormPage } from "../../src/pages/RecipeFormPage";
import { RecipeDetailPage } from "../../src/pages/RecipeDetailPage";
import { RecipesProvider } from "../../src/context/RecipesProvider";
import { loadRecipes } from "../../src/utils/storage";
import { strings } from "../../src/strings";

beforeEach(() => {
  localStorage.clear();
});

// The form navigates to the new recipe's page after saving, so the real
// detail page is part of the test. That also checks the whole chain:
// typing -> validation -> conversion -> saving -> the new recipe's page.
const renderForm = () => {
  const user = userEvent.setup();

  render(
    <MemoryRouter initialEntries={["/recipes/new"]}>
      <RecipesProvider>
        <Routes>
          <Route path="/recipes/new" element={<RecipeFormPage />} />
          <Route path="/recipes/:id" element={<RecipeDetailPage />} />
        </Routes>
      </RecipesProvider>
    </MemoryRouter>,
  );

  return { user };
};

const getTitleField = () => screen.getByLabelText(strings.form.title);
const getSaveButton = () =>
  screen.getByRole("button", { name: strings.form.save });

describe("RecipeFormPage", () => {
  describe("the form", () => {
    test("shows the heading, the title field and the save button", () => {
      renderForm();

      expect(
        screen.getByRole("heading", { level: 1, name: strings.form.newTitle }),
      ).toBeInTheDocument();
      expect(getTitleField()).toBeInTheDocument();
      expect(getSaveButton()).toBeInTheDocument();
    });

    test("has a link back to the list", () => {
      renderForm();

      expect(
        screen.getByRole("link", { name: strings.common.backToList }),
      ).toHaveAttribute("href", "/");
    });

    test("typing fills the title field", async () => {
      const { user } = renderForm();

      await user.type(getTitleField(), "Pasta");

      expect(getTitleField()).toHaveValue("Pasta");
    });
  });

  describe("validation", () => {
    test("shows no error before the form is submitted", () => {
      renderForm();

      expect(
        screen.queryByText(strings.errors.required),
      ).not.toBeInTheDocument();
    });

    test("an empty title shows the required error", async () => {
      const { user } = renderForm();

      await user.click(getSaveButton());

      expect(screen.getByText(strings.errors.required)).toBeInTheDocument();
    });

    test("a title with only spaces shows the required error", async () => {
      const { user } = renderForm();

      await user.type(getTitleField(), "   ");
      await user.click(getSaveButton());

      expect(screen.getByText(strings.errors.required)).toBeInTheDocument();
    });

    test("a failed submit neither saves nor leaves the form", async () => {
      const { user } = renderForm();

      await user.click(getSaveButton());

      expect(loadRecipes()).toStrictEqual([]);
      expect(
        screen.getByRole("heading", { level: 1, name: strings.form.newTitle }),
      ).toBeInTheDocument();
    });

    test("the error is linked to the field for screen readers", async () => {
      const { user } = renderForm();

      await user.click(getSaveButton());

      expect(getTitleField()).toHaveAttribute("aria-invalid", "true");
      expect(getTitleField()).toHaveAccessibleDescription(
        strings.errors.required,
      );
    });
  });

  describe("saving", () => {
    test("a valid submit goes to the page of the new recipe", async () => {
      const { user } = renderForm();

      await user.type(getTitleField(), "Pasta");
      await user.click(getSaveButton());

      expect(
        await screen.findByRole("heading", { level: 1, name: "Pasta" }),
      ).toBeInTheDocument();
    });

    test("the recipe is saved with the right values", async () => {
      const { user } = renderForm();

      await user.type(getTitleField(), "Pasta");
      await user.click(getSaveButton());
      await screen.findByRole("heading", { level: 1, name: "Pasta" });

      await waitFor(() => expect(loadRecipes()).toHaveLength(1));
      expect(loadRecipes()[0]).toStrictEqual({
        id: expect.any(String),
        title: "Pasta",
        sourceName: null,
        sourceURL: null,
        mealsQty: 1, // blank in the form, createRecipe supplies the default
        ingredients: [],
        modifiedIngredients: [],
        tags: [],
        createdAt: expect.any(String),
        lastCookedAt: null,
      });
    });

    test("the title is saved without the spaces around it", async () => {
      const { user } = renderForm();

      await user.type(getTitleField(), "  Pasta  ");
      await user.click(getSaveButton());
      await screen.findByRole("heading", { level: 1, name: "Pasta" });

      await waitFor(() => expect(loadRecipes()).toHaveLength(1));
      expect(loadRecipes()[0].title).toBe("Pasta");
    });
  });
});
