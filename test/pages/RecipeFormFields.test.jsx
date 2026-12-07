import { beforeEach, describe, expect, test } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Route, Routes } from "react-router";
import { RecipeFormPage } from "../../src/pages/RecipeFormPage";
import { RecipeDetailPage } from "../../src/pages/RecipeDetailPage";
import { RecipesProvider } from "../../src/context/RecipesProvider";
import { loadRecipes } from "../../src/utils/storage";
import { strings } from "../../src/strings";

// Strings these tests expect to exist in strings.js:
//   strings.form.title, .mealsQty, .sourceName, .sourceURL, .tags
//   strings.form.hints.tags
//   strings.errors.required
//   strings.errors.fields.mealsQty.invalid
//   strings.errors.fields.sourceURL.invalid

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

const field = (label) => screen.getByLabelText(label);

// Types text into the fields that are given, then does nothing else.
const fill = async (user, values) => {
  const labels = {
    title: strings.form.title,
    mealsQty: strings.form.mealsQty,
    sourceName: strings.form.sourceName,
    sourceURL: strings.form.sourceURL,
    tags: strings.form.tags,
  };

  for (const [name, text] of Object.entries(values)) {
    if (text) await user.type(field(labels[name]), text);
  }
};

const submit = (user) =>
  user.click(screen.getByRole("button", { name: strings.form.save }));

// Fills in the fields, submits, and waits until the recipe is saved.
const saveRecipe = async (user, values) => {
  await fill(user, values);
  await submit(user);
  await screen.findByRole("heading", { level: 1, name: values.title });
  await waitFor(() => expect(loadRecipes()).toHaveLength(1));
  return loadRecipes()[0];
};

describe("RecipeFormPage: the other fields", () => {
  describe("the fields", () => {
    test("shows a field for each of the four new values", () => {
      renderForm();

      expect(field(strings.form.mealsQty)).toBeInTheDocument();
      expect(field(strings.form.sourceName)).toBeInTheDocument();
      expect(field(strings.form.sourceURL)).toBeInTheDocument();
      expect(field(strings.form.tags)).toBeInTheDocument();
    });

    test("typing in one field does not change the others", async () => {
      const { user } = renderForm();

      await fill(user, { title: "Pasta", mealsQty: "4", tags: "uuni" });

      expect(field(strings.form.title)).toHaveValue("Pasta");
      expect(field(strings.form.mealsQty)).toHaveValue("4");
      expect(field(strings.form.tags)).toHaveValue("uuni");
      expect(field(strings.form.sourceName)).toHaveValue("");
      expect(field(strings.form.sourceURL)).toHaveValue("");
    });
  });

  describe("meals", () => {
    test("is saved as a number", async () => {
      const { user } = renderForm();

      const recipe = await saveRecipe(user, { title: "Pasta", mealsQty: "4" });

      expect(recipe.mealsQty).toBe(4);
    });

    test("is saved as 1 when left empty", async () => {
      const { user } = renderForm();

      const recipe = await saveRecipe(user, { title: "Pasta" });

      expect(recipe.mealsQty).toBe(1);
    });

    test.each([["abc"], ["0"], ["1,5"], ["-2"]])(
      "%j shows the meals error and saves nothing",
      async (text) => {
        const { user } = renderForm();

        await fill(user, { title: "Pasta", mealsQty: text });
        await submit(user);

        expect(
          screen.getByText(strings.errors.fields.mealsQty.invalid),
        ).toBeInTheDocument();
        expect(loadRecipes()).toStrictEqual([]);
      },
    );

    test("the error is linked to the meals field", async () => {
      const { user } = renderForm();

      await fill(user, { title: "Pasta", mealsQty: "abc" });
      await submit(user);

      expect(field(strings.form.mealsQty)).toHaveAttribute(
        "aria-invalid",
        "true",
      );
      expect(field(strings.form.mealsQty)).toHaveAccessibleDescription(
        expect.stringContaining(strings.errors.fields.mealsQty.invalid),
      );
    });
  });

  describe("source name", () => {
    test("is saved and shown on the recipe's page", async () => {
      const { user } = renderForm();

      const recipe = await saveRecipe(user, {
        title: "Pasta",
        sourceName: "Mummon keittokirja",
      });

      expect(recipe.sourceName).toBe("Mummon keittokirja");
      expect(screen.getByText("Mummon keittokirja")).toBeInTheDocument();
    });
  });

  describe("source URL", () => {
    test("a valid address is saved and shown as a link", async () => {
      const { user } = renderForm();

      const recipe = await saveRecipe(user, {
        title: "Pasta",
        sourceURL: "https://example.com/pasta",
      });

      expect(recipe.sourceURL).toBe("https://example.com/pasta");
      expect(
        screen.getByRole("link", { name: strings.detail.openSource }),
      ).toHaveAttribute("href", "https://example.com/pasta");
    });

    test("a name and an address together give a link with the name", async () => {
      const { user } = renderForm();

      await saveRecipe(user, {
        title: "Pasta",
        sourceName: "Mummon keittokirja",
        sourceURL: "https://example.com/pasta",
      });

      expect(
        screen.getByRole("link", { name: "Mummon keittokirja" }),
      ).toHaveAttribute("href", "https://example.com/pasta");
    });

    test.each([["example.com"], ["javascript:alert(1)"]])(
      "%j shows the address error and saves nothing",
      async (text) => {
        const { user } = renderForm();

        await fill(user, { title: "Pasta", sourceURL: text });
        await submit(user);

        expect(
          screen.getByText(strings.errors.fields.sourceURL.invalid),
        ).toBeInTheDocument();
        expect(loadRecipes()).toStrictEqual([]);
      },
    );
  });

  describe("tags", () => {
    test("are cleaned up and saved as a list", async () => {
      const { user } = renderForm();

      const recipe = await saveRecipe(user, {
        title: "Pasta",
        tags: "Pasta, #uuni",
      });

      expect(recipe.tags).toStrictEqual(["pasta", "uuni"]);
    });

    test("are shown with a # on the recipe's page", async () => {
      const { user } = renderForm();

      await saveRecipe(user, { title: "Pasta", tags: "pasta uuni" });

      expect(screen.getByText("#pasta")).toBeInTheDocument();
      expect(screen.getByText("#uuni")).toBeInTheDocument();
    });

    test("the field has a hint that screen readers read with it", () => {
      renderForm();

      expect(screen.getByText(strings.form.hints.tags)).toBeInTheDocument();
      expect(field(strings.form.tags)).toHaveAccessibleDescription(
        strings.form.hints.tags,
      );
    });
  });

  describe("errors together", () => {
    test("shows every error at once", async () => {
      const { user } = renderForm();

      // no title, a bad meals value and a bad address
      await fill(user, { mealsQty: "abc", sourceURL: "example.com" });
      await submit(user);

      expect(screen.getByText(strings.errors.required)).toBeInTheDocument();
      expect(
        screen.getByText(strings.errors.fields.mealsQty.invalid),
      ).toBeInTheDocument();
      expect(
        screen.getByText(strings.errors.fields.sourceURL.invalid),
      ).toBeInTheDocument();
      expect(loadRecipes()).toStrictEqual([]);
    });

    test("a corrected form can be submitted after errors", async () => {
      const { user } = renderForm();

      await submit(user); // fails: the title is missing
      expect(screen.getByText(strings.errors.required)).toBeInTheDocument();

      await fill(user, { title: "Pasta" });
      await submit(user);

      expect(
        await screen.findByRole("heading", { level: 1, name: "Pasta" }),
      ).toBeInTheDocument();
    });
  });

  describe("a full recipe", () => {
    test("every field goes through the whole chain", async () => {
      const { user } = renderForm();

      const recipe = await saveRecipe(user, {
        title: "Makaroonilaatikko",
        mealsQty: "4",
        sourceName: "Mummon keittokirja",
        sourceURL: "https://example.com/makaroonilaatikko",
        tags: "arkiruoka, uuni",
      });

      expect(recipe).toStrictEqual({
        id: expect.any(String),
        title: "Makaroonilaatikko",
        sourceName: "Mummon keittokirja",
        sourceURL: "https://example.com/makaroonilaatikko",
        mealsQty: 4,
        ingredients: [],
        modifiedIngredients: [],
        tags: ["arkiruoka", "uuni"],
        createdAt: expect.any(String),
        lastCookedAt: null,
      });
    });
  });
});
