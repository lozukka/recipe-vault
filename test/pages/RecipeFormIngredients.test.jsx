import { beforeEach, describe, expect, test } from "vitest";
import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Route, Routes } from "react-router";
import { RecipeFormPage } from "../../src/pages/RecipeFormPage";
import { RecipeDetailPage } from "../../src/pages/RecipeDetailPage";
import { RecipesProvider } from "../../src/context/RecipesProvider";
import { loadRecipes } from "../../src/utils/storage";
import { UNITS } from "../../src/constants";
import { strings } from "../../src/strings";

// Strings these tests expect to exist in strings.js
// (the row texts are functions that take the row number, starting from 1):
//   strings.form.title
//   strings.form.addIngredient, strings.form.addModifiedIngredient
//   strings.form.ingredientRow.quantity(n) / .unit(n) / .name(n) / .remove(n)
//   strings.form.modifiedRow.quantity(n) / .unit(n) / .name(n) / .note(n) / .remove(n)
//   strings.errors.required
//   strings.errors.fields.name.required
//   strings.errors.fields.quantity.invalid
//
// Rows are found by their aria-label, which includes the row number.

beforeEach(() => {
  localStorage.clear();
});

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

// group is "ingredientRow" or "modifiedRow"; kind is "quantity", "name", ...
const rowField = (group, kind, n) =>
  screen.getByLabelText(strings.form[group][kind](n));

const queryRowField = (group, kind, n) =>
  screen.queryByLabelText(strings.form[group][kind](n));

const removeButton = (group, n) =>
  screen.getByRole("button", { name: strings.form[group].remove(n) });

const addIngredientButton = () =>
  screen.getByRole("button", { name: strings.form.addIngredient });

const addModifiedButton = () =>
  screen.getByRole("button", { name: strings.form.addModifiedIngredient });

// Types into the fields of one row. The unit is chosen from the dropdown.
const fillRow = async (user, group, n, { quantity, unit, name, note }) => {
  if (quantity) await user.type(rowField(group, "quantity", n), quantity);
  if (unit) await user.selectOptions(rowField(group, "unit", n), unit);
  if (name) await user.type(rowField(group, "name", n), name);
  if (note) await user.type(rowField(group, "note", n), note);
};

const fillTitle = (user, title) =>
  user.type(screen.getByLabelText(strings.form.title), title);

const submit = (user) =>
  user.click(screen.getByRole("button", { name: strings.form.save }));

// Submits, waits until the recipe is saved, and returns the stored recipe.
const submitAndGetRecipe = async (user, title) => {
  await submit(user);
  await screen.findByRole("heading", { level: 1, name: title });
  await waitFor(() => expect(loadRecipes()).toHaveLength(1));
  return loadRecipes()[0];
};

describe("RecipeFormPage: ingredient rows", () => {
  describe("adding and removing rows", () => {
    test("a new form has one empty ingredient row and no modified rows", () => {
      renderForm();

      expect(rowField("ingredientRow", "name", 1)).toHaveValue("");
      expect(queryRowField("ingredientRow", "name", 2)).not.toBeInTheDocument();
      expect(queryRowField("modifiedRow", "name", 1)).not.toBeInTheDocument();
    });

    test("the add button adds a row", async () => {
      const { user } = renderForm();

      await user.click(addIngredientButton());

      expect(rowField("ingredientRow", "name", 2)).toBeInTheDocument();
    });

    test("the remove button removes the right row and keeps the typed text", async () => {
      const { user } = renderForm();
      await user.click(addIngredientButton());
      await user.click(addIngredientButton());
      await fillRow(user, "ingredientRow", 1, { name: "a" });
      await fillRow(user, "ingredientRow", 2, { name: "b" });
      await fillRow(user, "ingredientRow", 3, { name: "c" });

      await user.click(removeButton("ingredientRow", 2));

      expect(rowField("ingredientRow", "name", 1)).toHaveValue("a");
      expect(rowField("ingredientRow", "name", 2)).toHaveValue("c");
      expect(queryRowField("ingredientRow", "name", 3)).not.toBeInTheDocument();
    });

    test("all rows can be removed", async () => {
      const { user } = renderForm();

      await user.click(removeButton("ingredientRow", 1));

      expect(queryRowField("ingredientRow", "name", 1)).not.toBeInTheDocument();
      expect(addIngredientButton()).toBeInTheDocument();
    });

    test("adding and removing rows does not submit the form", async () => {
      const { user } = renderForm();

      await user.click(addIngredientButton());
      await user.click(removeButton("ingredientRow", 2));

      expect(
        screen.queryByText(strings.errors.required),
      ).not.toBeInTheDocument();
      expect(loadRecipes()).toStrictEqual([]);
    });

    test("typing in one row does not change the others", async () => {
      const { user } = renderForm();
      await user.click(addIngredientButton());

      await fillRow(user, "ingredientRow", 2, {
        quantity: "3",
        name: "kananmunaa",
      });

      expect(rowField("ingredientRow", "quantity", 1)).toHaveValue("");
      expect(rowField("ingredientRow", "name", 1)).toHaveValue("");
      expect(rowField("ingredientRow", "quantity", 2)).toHaveValue("3");
    });
  });

  describe("the unit dropdown", () => {
    test("offers an empty choice and every unit", () => {
      renderForm();

      const options = within(rowField("ingredientRow", "unit", 1)).getAllByRole(
        "option",
      );

      expect(options).toHaveLength(UNITS.length + 1);
      expect(options[0].value).toBe("");
      expect(options.slice(1).map((option) => option.value)).toStrictEqual(
        UNITS,
      );
    });
  });

  describe("saving ingredients", () => {
    test("rows are saved with converted values", async () => {
      const { user } = renderForm();
      await fillTitle(user, "Pasta");
      await user.click(addIngredientButton());
      await fillRow(user, "ingredientRow", 1, {
        quantity: "0,5",
        unit: "dl",
        name: "kermaa",
      });
      await fillRow(user, "ingredientRow", 2, { name: "suolaa" });

      const recipe = await submitAndGetRecipe(user, "Pasta");

      expect(recipe.ingredients).toStrictEqual([
        { quantity: 0.5, unit: "dl", name: "kermaa" },
        { quantity: null, unit: null, name: "suolaa" },
      ]);
    });

    test("empty rows are not saved", async () => {
      const { user } = renderForm();
      await fillTitle(user, "Pasta");
      await user.click(addIngredientButton());
      await user.click(addIngredientButton());
      await fillRow(user, "ingredientRow", 2, { name: "suolaa" });

      const recipe = await submitAndGetRecipe(user, "Pasta");

      expect(recipe.ingredients).toStrictEqual([
        { quantity: null, unit: null, name: "suolaa" },
      ]);
    });

    test("the saved ingredients are shown on the recipe's page", async () => {
      const { user } = renderForm();
      await fillTitle(user, "Pasta");
      await fillRow(user, "ingredientRow", 1, {
        quantity: "0,5",
        unit: "dl",
        name: "kermaa",
      });

      await submitAndGetRecipe(user, "Pasta");

      expect(screen.getByText("0,5 dl kermaa")).toBeInTheDocument();
    });
  });

  describe("errors in rows", () => {
    test("a quantity without a name shows the name error on that row only", async () => {
      const { user } = renderForm();
      await fillTitle(user, "Pasta");
      await user.click(addIngredientButton());
      await fillRow(user, "ingredientRow", 1, { name: "suolaa" });
      await fillRow(user, "ingredientRow", 2, { quantity: "2" });

      await submit(user);

      expect(
        screen.getAllByText(strings.errors.fields.name.required),
      ).toHaveLength(1);
      expect(rowField("ingredientRow", "name", 2)).toHaveAttribute(
        "aria-invalid",
        "true",
      );
      expect(rowField("ingredientRow", "name", 1)).toHaveAttribute(
        "aria-invalid",
        "false",
      );
      expect(loadRecipes()).toStrictEqual([]);
    });

    test("a quantity that is not a number shows the quantity error", async () => {
      const { user } = renderForm();
      await fillTitle(user, "Pasta");
      await fillRow(user, "ingredientRow", 1, {
        quantity: "abc",
        name: "kermaa",
      });

      await submit(user);

      expect(
        screen.getByText(strings.errors.fields.quantity.invalid),
      ).toBeInTheDocument();
      expect(rowField("ingredientRow", "quantity", 1)).toHaveAttribute(
        "aria-invalid",
        "true",
      );
    });

    test("the error is linked to its field for screen readers", async () => {
      const { user } = renderForm();
      await fillTitle(user, "Pasta");
      await fillRow(user, "ingredientRow", 1, { quantity: "2" });

      await submit(user);

      expect(rowField("ingredientRow", "name", 1)).toHaveAccessibleDescription(
        strings.errors.fields.name.required,
      );
    });

    test("removing the row with the error removes the error", async () => {
      const { user } = renderForm();
      await fillTitle(user, "Pasta");
      await user.click(addIngredientButton());
      await fillRow(user, "ingredientRow", 1, { name: "suolaa" });
      await fillRow(user, "ingredientRow", 2, { quantity: "2" });
      await submit(user);
      expect(
        screen.getByText(strings.errors.fields.name.required),
      ).toBeInTheDocument();

      await user.click(removeButton("ingredientRow", 2));

      expect(
        screen.queryByText(strings.errors.fields.name.required),
      ).not.toBeInTheDocument();
    });
  });
});

describe("RecipeFormPage: modified ingredient rows", () => {
  test("the add button adds a row that has a note field", async () => {
    const { user } = renderForm();

    await user.click(addModifiedButton());

    expect(rowField("modifiedRow", "name", 1)).toBeInTheDocument();
    expect(rowField("modifiedRow", "note", 1)).toBeInTheDocument();
  });

  test("a new form has no note field, because it has no modified rows yet", () => {
    renderForm();

    expect(queryRowField("modifiedRow", "note", 1)).not.toBeInTheDocument();
  });

  test("the two lists are independent", async () => {
    const { user } = renderForm();

    await user.click(addModifiedButton());
    await user.click(addModifiedButton());

    expect(rowField("modifiedRow", "name", 2)).toBeInTheDocument();
    expect(queryRowField("ingredientRow", "name", 2)).not.toBeInTheDocument();
  });

  test("a modified row is saved with its note", async () => {
    const { user } = renderForm();
    await fillTitle(user, "Makaroonilaatikko");
    await user.click(addModifiedButton());
    await fillRow(user, "modifiedRow", 1, {
      quantity: "150",
      unit: "g",
      name: "pekonia",
      note: "lisäys",
    });

    const recipe = await submitAndGetRecipe(user, "Makaroonilaatikko");

    expect(recipe.modifiedIngredients).toStrictEqual([
      { quantity: 150, unit: "g", name: "pekonia", note: "lisäys" },
    ]);
  });

  test("a blank note is saved as null, and a quantity of zero is kept", async () => {
    const { user } = renderForm();
    await fillTitle(user, "Pasta");
    await user.click(addModifiedButton());
    await fillRow(user, "modifiedRow", 1, {
      quantity: "0",
      unit: "g",
      name: "jauhelihaa",
    });

    const recipe = await submitAndGetRecipe(user, "Pasta");

    expect(recipe.modifiedIngredients).toStrictEqual([
      { quantity: 0, unit: "g", name: "jauhelihaa", note: null },
    ]);
  });

  test("a note without a name shows the name error on that row", async () => {
    const { user } = renderForm();
    await fillTitle(user, "Pasta");
    await user.click(addModifiedButton());
    await fillRow(user, "modifiedRow", 1, { note: "lisäys" });

    await submit(user);

    expect(
      screen.getByText(strings.errors.fields.name.required),
    ).toBeInTheDocument();
    expect(rowField("modifiedRow", "name", 1)).toHaveAttribute(
      "aria-invalid",
      "true",
    );
    expect(loadRecipes()).toStrictEqual([]);
  });

  test("the saved modified ingredients are shown on the recipe's page", async () => {
    const { user } = renderForm();
    await fillTitle(user, "Makaroonilaatikko");
    await user.click(addModifiedButton());
    await fillRow(user, "modifiedRow", 1, {
      quantity: "150",
      unit: "g",
      name: "pekonia",
      note: "lisäys",
    });

    await submitAndGetRecipe(user, "Makaroonilaatikko");

    expect(screen.getByText("150 g pekonia (lisäys)")).toBeInTheDocument();
  });
});

describe("RecipeFormPage: a full recipe with ingredients", () => {
  test("both lists go through the whole chain", async () => {
    const { user } = renderForm();
    await fillTitle(user, "Makaroonilaatikko");
    await fillRow(user, "ingredientRow", 1, {
      quantity: "300",
      unit: "g",
      name: "makaronia",
    });
    await user.click(addIngredientButton());
    await fillRow(user, "ingredientRow", 2, {
      quantity: "0,5",
      unit: "l",
      name: "maitoa",
    });
    await user.click(addModifiedButton());
    await fillRow(user, "modifiedRow", 1, {
      quantity: "150",
      unit: "g",
      name: "pekonia",
      note: "lisäys",
    });

    const recipe = await submitAndGetRecipe(user, "Makaroonilaatikko");

    expect(recipe).toStrictEqual({
      id: expect.any(String),
      title: "Makaroonilaatikko",
      sourceName: null,
      sourceURL: null,
      mealsQty: 1,
      ingredients: [
        { quantity: 300, unit: "g", name: "makaronia" },
        { quantity: 0.5, unit: "l", name: "maitoa" },
      ],
      modifiedIngredients: [
        { quantity: 150, unit: "g", name: "pekonia", note: "lisäys" },
      ],
      tags: [],
      createdAt: expect.any(String),
      lastCookedAt: null,
    });
  });
});
