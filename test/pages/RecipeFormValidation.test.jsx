import { beforeEach, describe, expect, test } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Route, Routes } from "react-router";
import { RecipeFormPage } from "../../src/pages/RecipeFormPage";
import { RecipeDetailPage } from "../../src/pages/RecipeDetailPage";
import { RecipesProvider } from "../../src/context/RecipesProvider";
import { strings } from "../../src/strings";

// Uses the same strings as the other form tests:
//   strings.form.title, .mealsQty, .sourceURL, .addIngredient, .addModifiedIngredient
//   strings.form.ingredientRow.quantity(n) / .name(n)
//   strings.form.modifiedRow.name(n) / .note(n)
//   strings.errors.required
//   strings.errors.fields.mealsQty.invalid
//   strings.errors.fields.sourceURL.invalid
//   strings.errors.fields.name.required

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

const titleField = () => screen.getByLabelText(strings.form.title);
const mealsField = () => screen.getByLabelText(strings.form.mealsQty);
const sourceURLField = () => screen.getByLabelText(strings.form.sourceURL);
const ingredientName = (n) =>
  screen.getByLabelText(strings.form.ingredientRow.name(n));
const ingredientQuantity = (n) =>
  screen.getByLabelText(strings.form.ingredientRow.quantity(n));
const modifiedName = (n) =>
  screen.getByLabelText(strings.form.modifiedRow.name(n));
const modifiedNote = (n) =>
  screen.getByLabelText(strings.form.modifiedRow.note(n));

const submit = (user) =>
  user.click(screen.getByRole("button", { name: strings.form.save }));

const requiredError = () => screen.queryByText(strings.errors.required);
const mealsError = () =>
  screen.queryByText(strings.errors.fields.mealsQty.invalid);
const nameError = () => screen.queryByText(strings.errors.fields.name.required);

describe("RecipeFormPage: validation while editing", () => {
  describe("before the first submit", () => {
    test("typing invalid values shows no errors yet", async () => {
      const { user } = renderForm();

      await user.type(mealsField(), "abc");
      await user.type(sourceURLField(), "example.com");

      expect(mealsError()).not.toBeInTheDocument();
      expect(
        screen.queryByText(strings.errors.fields.sourceURL.invalid),
      ).not.toBeInTheDocument();
    });

    test("an empty title is not an error until the form is submitted", async () => {
      const { user } = renderForm();

      await user.type(titleField(), "a");
      await user.clear(titleField());

      expect(requiredError()).not.toBeInTheDocument();
    });

    test("adding an empty ingredient row shows no error", async () => {
      const { user } = renderForm();

      await user.click(
        screen.getByRole("button", { name: strings.form.addIngredient }),
      );

      expect(nameError()).not.toBeInTheDocument();
    });
  });

  describe("after a failed submit", () => {
    test("an error disappears as soon as the field is fixed", async () => {
      const { user } = renderForm();
      await submit(user);
      expect(requiredError()).toBeInTheDocument();

      await user.type(titleField(), "P");

      expect(requiredError()).not.toBeInTheDocument();
      expect(titleField()).toHaveAttribute("aria-invalid", "false");
    });

    test("the error comes back if the field becomes invalid again", async () => {
      const { user } = renderForm();
      await submit(user);
      await user.type(titleField(), "Pasta");
      expect(requiredError()).not.toBeInTheDocument();

      await user.clear(titleField());

      expect(requiredError()).toBeInTheDocument();
    });

    test("another field shows its error right away when it becomes invalid", async () => {
      const { user } = renderForm();
      await submit(user); // fails: no title

      await user.type(mealsField(), "abc");

      expect(mealsError()).toBeInTheDocument();
    });

    test("fixing one error keeps the others", async () => {
      const { user } = renderForm();
      await user.type(mealsField(), "abc");
      await submit(user); // fails: no title, bad meals
      expect(requiredError()).toBeInTheDocument();
      expect(mealsError()).toBeInTheDocument();

      await user.type(titleField(), "Pasta");

      expect(requiredError()).not.toBeInTheDocument();
      expect(mealsError()).toBeInTheDocument();
    });

    test("adding an empty row afterwards does not create an error", async () => {
      const { user } = renderForm();
      await submit(user);

      await user.click(
        screen.getByRole("button", { name: strings.form.addIngredient }),
      );

      expect(nameError()).not.toBeInTheDocument();
    });

    test("an ingredient row error disappears when the name is typed", async () => {
      const { user } = renderForm();
      await user.type(titleField(), "Pasta");
      await user.type(ingredientQuantity(1), "2");
      await submit(user);
      expect(nameError()).toBeInTheDocument();

      await user.type(ingredientName(1), "kermaa");

      expect(nameError()).not.toBeInTheDocument();
    });

    test("a modified row shows its error as soon as a note is typed without a name", async () => {
      const { user } = renderForm();
      await submit(user); // fails: no title
      await user.click(
        screen.getByRole("button", {
          name: strings.form.addModifiedIngredient,
        }),
      );

      await user.type(modifiedNote(1), "lisäys");

      expect(nameError()).toBeInTheDocument();
      expect(modifiedName(1)).toHaveAttribute("aria-invalid", "true");
    });

    test("the form can be submitted once everything is fixed", async () => {
      const { user } = renderForm();
      await submit(user);

      await user.type(titleField(), "Pasta");
      await submit(user);

      expect(
        await screen.findByRole("heading", { level: 1, name: "Pasta" }),
      ).toBeInTheDocument();
    });
  });

  describe("focus after a failed submit", () => {
    test("moves to the title when it is missing", async () => {
      const { user } = renderForm();

      await submit(user);

      expect(titleField()).toHaveFocus();
    });

    test("moves to the first invalid field when the title is fine", async () => {
      const { user } = renderForm();
      await user.type(titleField(), "Pasta");
      await user.type(mealsField(), "abc");

      await submit(user);

      expect(mealsField()).toHaveFocus();
    });

    test("moves to the first of several invalid fields, in page order", async () => {
      const { user } = renderForm();
      await user.type(mealsField(), "abc");
      await user.type(sourceURLField(), "example.com");

      await submit(user); // errors: title, meals and address

      expect(titleField()).toHaveFocus();
    });

    test("moves into an ingredient row when that is the only problem", async () => {
      const { user } = renderForm();
      await user.type(titleField(), "Pasta");
      await user.type(ingredientQuantity(1), "2");

      await submit(user);

      expect(ingredientName(1)).toHaveFocus();
    });

    test("moves again on the next failed submit", async () => {
      const { user } = renderForm();
      await submit(user);
      expect(titleField()).toHaveFocus();

      await user.type(titleField(), "Pasta");
      await user.type(mealsField(), "abc");
      await submit(user);

      expect(mealsField()).toHaveFocus();
    });

    test("is not taken away while typing in another field afterwards", async () => {
      const { user } = renderForm();
      await submit(user); // focus goes to the title, which has an error

      // the person moves on to the meals field and types something invalid
      await user.click(mealsField());
      await user.keyboard("abc");

      expect(mealsError()).toBeInTheDocument(); // live error shows...
      expect(mealsField()).toHaveFocus(); // ...but focus stays where they type
      expect(mealsField()).toHaveValue("abc");
    });
  });
});
