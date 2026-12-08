import { beforeEach, describe, expect, test } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Route, Routes } from "react-router";
import { RecipeEditPage } from "../../src/pages/RecipeEditPage";
import { RecipeDetailPage } from "../../src/pages/RecipeDetailPage";
import { RecipesProvider } from "../../src/context/RecipesProvider";
import { createRecipe } from "../../src/utils/recipe";
import { loadRecipes, saveRecipes } from "../../src/utils/storage";
import { strings } from "../../src/strings";

// Strings these tests expect to exist in strings.js, besides the ones the
// other form tests use:
//   strings.form.editTitle, strings.form.cancel
//   strings.detail.edit          (the "edit" link on the recipe's page)
//   strings.detail.notFound, strings.common.backToList

beforeEach(() => {
  localStorage.clear();
});

const makaroonilaatikko = () =>
  createRecipe({
    title: "Makaroonilaatikko",
    sourceName: "Mummon keittokirja",
    sourceURL: "https://example.com/makaroonilaatikko",
    mealsQty: 4,
    tags: ["arkiruoka", "uuni"],
    ingredients: [
      { quantity: 0.5, unit: "kg", name: "porkkanaa" },
      { name: "suolaa" },
    ],
    modifiedIngredients: [
      { quantity: 150, unit: "g", name: "pekonia", note: "lisäys" },
    ],
    lastCookedAt: "2026-10-28T12:00:00.000Z",
  });

// Saves the recipes first (the provider reads storage on startup),
// then opens the edit page of one of them.
const renderEdit = (recipes, id = recipes[0].id) => {
  saveRecipes(recipes);
  const user = userEvent.setup();

  render(
    <MemoryRouter initialEntries={[`/recipes/${id}/edit`]}>
      <RecipesProvider>
        <Routes>
          <Route path="/recipes/:id/edit" element={<RecipeEditPage />} />
          <Route path="/recipes/:id" element={<RecipeDetailPage />} />
        </Routes>
      </RecipesProvider>
    </MemoryRouter>,
  );

  return { user };
};

const renderDetail = (recipes, id = recipes[0].id) => {
  saveRecipes(recipes);

  render(
    <MemoryRouter initialEntries={[`/recipes/${id}`]}>
      <RecipesProvider>
        <Routes>
          <Route path="/recipes/:id" element={<RecipeDetailPage />} />
        </Routes>
      </RecipesProvider>
    </MemoryRouter>,
  );
};

const field = (label) => screen.getByLabelText(label);
const row = (group, kind, n) => field(strings.form[group][kind](n));
const queryRow = (group, kind, n) =>
  screen.queryByLabelText(strings.form[group][kind](n));

const submit = (user) =>
  user.click(screen.getByRole("button", { name: strings.form.save }));

const storedRecipe = (id) => loadRecipes().find((recipe) => recipe.id === id);

describe("RecipeEditPage", () => {
  describe("an unknown recipe", () => {
    test("shows a not found message and a link back to the list", () => {
      renderEdit([makaroonilaatikko()], "does-not-exist");

      expect(screen.getByText(strings.detail.notFound)).toBeInTheDocument();
      expect(
        screen.getByRole("link", { name: strings.common.backToList }),
      ).toHaveAttribute("href", "/");
    });
  });

  describe("the starting values", () => {
    test("shows the edit heading", () => {
      renderEdit([makaroonilaatikko()]);

      expect(
        screen.getByRole("heading", { level: 1, name: strings.form.editTitle }),
      ).toBeInTheDocument();
    });

    test("the simple fields have the recipe's values as text", () => {
      renderEdit([makaroonilaatikko()]);

      expect(field(strings.form.title)).toHaveValue("Makaroonilaatikko");
      expect(field(strings.form.mealsQty)).toHaveValue("4");
      expect(field(strings.form.sourceName)).toHaveValue("Mummon keittokirja");
      expect(field(strings.form.sourceURL)).toHaveValue(
        "https://example.com/makaroonilaatikko",
      );
      expect(field(strings.form.tags)).toHaveValue("arkiruoka, uuni");
    });

    test("the ingredient rows have the recipe's values as text", () => {
      renderEdit([makaroonilaatikko()]);

      expect(row("ingredientRow", "quantity", 1)).toHaveValue("0,5");
      expect(row("ingredientRow", "unit", 1)).toHaveValue("kg");
      expect(row("ingredientRow", "name", 1)).toHaveValue("porkkanaa");

      expect(row("ingredientRow", "quantity", 2)).toHaveValue("");
      expect(row("ingredientRow", "unit", 2)).toHaveValue("");
      expect(row("ingredientRow", "name", 2)).toHaveValue("suolaa");
    });

    test("there are no extra empty rows", () => {
      renderEdit([makaroonilaatikko()]);

      expect(queryRow("ingredientRow", "name", 3)).not.toBeInTheDocument();
      expect(queryRow("modifiedRow", "name", 2)).not.toBeInTheDocument();
    });

    test("the modified ingredient rows have the recipe's values, with the note", () => {
      renderEdit([makaroonilaatikko()]);

      expect(row("modifiedRow", "quantity", 1)).toHaveValue("150");
      expect(row("modifiedRow", "unit", 1)).toHaveValue("g");
      expect(row("modifiedRow", "name", 1)).toHaveValue("pekonia");
      expect(row("modifiedRow", "note", 1)).toHaveValue("lisäys");
    });

    test("a recipe with only a title gives an empty form with that title", () => {
      renderEdit([createRecipe({ title: "Pannukakku" })]);

      expect(field(strings.form.title)).toHaveValue("Pannukakku");
      expect(field(strings.form.sourceName)).toHaveValue("");
      expect(field(strings.form.tags)).toHaveValue("");
      expect(queryRow("ingredientRow", "name", 1)).not.toBeInTheDocument();
    });
  });
  /*
  describe("saving changes", () => {
    test("goes to the recipe's page and shows the new title", async () => {
      const { user } = renderEdit([makaroonilaatikko()]);

      await user.clear(field(strings.form.title));
      await user.type(field(strings.form.title), "Uusi nimi");
      await submit(user);

      expect(
        await screen.findByRole("heading", { level: 1, name: "Uusi nimi" }),
      ).toBeInTheDocument();
    });

    test("only the title changes, and everything else stays the same", async () => {
      const recipe = makaroonilaatikko();
      const { user } = renderEdit([recipe]);

      await user.clear(field(strings.form.title));
      await user.type(field(strings.form.title), "Uusi nimi");
      await submit(user);
      await screen.findByRole("heading", { level: 1, name: "Uusi nimi" });

      // id, createdAt and lastCookedAt are not in the form, so they must
      // be carried over from the old recipe
      await waitFor(() =>
        expect(storedRecipe(recipe.id).title).toBe("Uusi nimi"),
      );
      expect(storedRecipe(recipe.id)).toStrictEqual({
        ...recipe,
        title: "Uusi nimi",
      });
    });

    test("saving without any changes keeps the recipe exactly as it was", async () => {
      const recipe = makaroonilaatikko();
      const { user } = renderEdit([recipe]);

      await submit(user);
      await screen.findByRole("heading", { level: 1, name: recipe.title });

      expect(storedRecipe(recipe.id)).toStrictEqual(recipe);
    });

    test("does not create a copy, and leaves the other recipes alone", async () => {
      const recipe = makaroonilaatikko();
      const other = createRecipe({ title: "Keitto", tags: ["keitto"] });
      const { user } = renderEdit([recipe, other]);

      await user.clear(field(strings.form.title));
      await user.type(field(strings.form.title), "Uusi nimi");
      await submit(user);
      await screen.findByRole("heading", { level: 1, name: "Uusi nimi" });

      await waitFor(() =>
        expect(storedRecipe(recipe.id).title).toBe("Uusi nimi"),
      );
      expect(loadRecipes()).toHaveLength(2);
      expect(storedRecipe(other.id)).toStrictEqual(other);
    });

    test("a changed quantity is saved as a number", async () => {
      const recipe = makaroonilaatikko();
      const { user } = renderEdit([recipe]);

      await user.clear(row("ingredientRow", "quantity", 1));
      await user.type(row("ingredientRow", "quantity", 1), "1,5");
      await submit(user);
      await screen.findByRole("heading", { level: 1, name: recipe.title });

      await waitFor(() =>
        expect(storedRecipe(recipe.id).ingredients[0].quantity).toBe(1.5),
      );
    });

    test("a removed ingredient row is removed from the recipe", async () => {
      const recipe = makaroonilaatikko();
      const { user } = renderEdit([recipe]);

      await user.click(
        screen.getByRole("button", {
          name: strings.form.ingredientRow.remove(2),
        }),
      );
      await submit(user);
      await screen.findByRole("heading", { level: 1, name: recipe.title });

      await waitFor(() =>
        expect(storedRecipe(recipe.id).ingredients).toStrictEqual([
          { quantity: 0.5, unit: "kg", name: "porkkanaa" },
        ]),
      );
    });

    test("a cleared field is cleared in the recipe", async () => {
      const recipe = makaroonilaatikko();
      const { user } = renderEdit([recipe]);

      await user.clear(field(strings.form.sourceName));
      await user.clear(field(strings.form.tags));
      await submit(user);
      await screen.findByRole("heading", { level: 1, name: recipe.title });

      await waitFor(() =>
        expect(storedRecipe(recipe.id).sourceName).toBeNull(),
      );
      expect(storedRecipe(recipe.id).tags).toStrictEqual([]);
    });
  });*/
  /*
  describe("validation", () => {
    test("an empty title shows the error and changes nothing", async () => {
      const recipe = makaroonilaatikko();
      const { user } = renderEdit([recipe]);

      await user.clear(field(strings.form.title));
      await submit(user);

      expect(screen.getByText(strings.errors.required)).toBeInTheDocument();
      expect(field(strings.form.title)).toHaveFocus();
      expect(
        screen.getByRole("heading", { level: 1, name: strings.form.editTitle }),
      ).toBeInTheDocument();
      expect(storedRecipe(recipe.id)).toStrictEqual(recipe);
    });
  });*/
  /*
  describe("cancelling", () => {
    test("the cancel link goes back to the recipe", () => {
      const recipe = makaroonilaatikko();
      renderEdit([recipe]);

      expect(
        screen.getByRole("link", { name: strings.form.cancel }),
      ).toHaveAttribute("href", `/recipes/${recipe.id}`);
    });

    test("cancelling throws away the changes", async () => {
      const recipe = makaroonilaatikko();
      const { user } = renderEdit([recipe]);

      await user.type(field(strings.form.title), " muutettu");
      await user.click(screen.getByRole("link", { name: strings.form.cancel }));

      expect(
        await screen.findByRole("heading", { level: 1, name: recipe.title }),
      ).toBeInTheDocument();
      expect(storedRecipe(recipe.id)).toStrictEqual(recipe);
    });
  });*/
});
/*
describe("the edit link on the recipe's page", () => {
  test("goes to the edit page of that recipe", () => {
    const recipe = makaroonilaatikko();
    renderDetail([recipe]);

    expect(
      screen.getByRole("link", { name: strings.detail.edit }),
    ).toHaveAttribute("href", `/recipes/${recipe.id}/edit`);
  });
});*/
