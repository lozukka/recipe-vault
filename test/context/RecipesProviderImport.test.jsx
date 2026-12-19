import { beforeEach, describe, expect, test } from "vitest";
import { act, renderHook, waitFor } from "@testing-library/react";
import { RecipesProvider } from "../../src/context/RecipesProvider";
import { useRecipes } from "../../src/hooks/useRecipes";
import { createRecipe } from "../../src/utils/recipe";
import { loadRecipes, saveRecipes } from "../../src/utils/storage";

// importRecipes(incoming) is the provider's function for backup files:
//  - it merges the recipes into the state (an id that exists is skipped)
//  - it returns how many were added and how many were skipped
//  - it does NOT make new ids or dates: the recipes were checked and cleaned
//    before they get here, and keep their own
// Saving to storage needs no new code, because the provider already saves
// whenever the list changes.

beforeEach(() => {
  localStorage.clear();
});

const pasta = () => createRecipe({ title: "Pasta" });
const soup = () => createRecipe({ title: "Keitto" });
const pizza = () => createRecipe({ title: "Pizza" });

// Saves the recipes first (the provider reads storage on startup),
// then runs useRecipes() inside the provider.
const renderRecipes = (stored = []) => {
  saveRecipes(stored);
  return renderHook(() => useRecipes(), { wrapper: RecipesProvider });
};

// Calls importRecipes inside act, so React processes the state change, and
// returns what importRecipes returned.
const importRecipes = (result, incoming) => {
  let outcome;
  act(() => {
    outcome = result.current.importRecipes(incoming);
  });
  return outcome;
};

describe("RecipesProvider: importRecipes", () => {
  test("is part of what useRecipes gives", () => {
    const { result } = renderRecipes();

    expect(typeof result.current.importRecipes).toBe("function");
  });

  describe("the result", () => {
    test("counts the recipes that were added", () => {
      const { result } = renderRecipes();

      const outcome = importRecipes(result, [pasta(), soup()]);

      expect(outcome).toStrictEqual({ added: 2, skipped: 0 });
    });

    test("counts the recipes that were skipped", () => {
      const existing = pasta();
      const { result } = renderRecipes([existing]);

      const outcome = importRecipes(result, [existing, soup(), pizza()]);

      expect(outcome).toStrictEqual({ added: 2, skipped: 1 });
    });

    test("importing nothing gives zeros", () => {
      const { result } = renderRecipes([pasta()]);

      expect(importRecipes(result, [])).toStrictEqual({
        added: 0,
        skipped: 0,
      });
    });

    test("importing the same file twice adds nothing the second time", () => {
      const { result } = renderRecipes();
      const incoming = [pasta(), soup()];

      importRecipes(result, incoming);
      const second = importRecipes(result, incoming);

      expect(second).toStrictEqual({ added: 0, skipped: 2 });
      expect(result.current.recipes).toHaveLength(2);
    });
  });

  describe("the state", () => {
    test("the imported recipes appear after the existing ones", () => {
      const existing = pasta();
      const incoming = [soup(), pizza()];
      const { result } = renderRecipes([existing]);

      importRecipes(result, incoming);

      expect(result.current.recipes).toStrictEqual([existing, ...incoming]);
    });

    test("the imported recipes keep their own ids and dates", () => {
      const recipe = createRecipe({
        title: "Pasta",
        lastCookedAt: "2026-10-28T12:00:00.000Z",
      });
      const { result } = renderRecipes();

      importRecipes(result, [recipe]);

      expect(result.current.recipes).toStrictEqual([recipe]);
    });

    test("a recipe whose id already exists is not changed", () => {
      const existing = pasta();
      const { result } = renderRecipes([existing]);

      importRecipes(result, [{ ...existing, title: "Pasta, muutettu" }]);

      expect(result.current.recipes).toStrictEqual([existing]);
    });
  });

  describe("saving", () => {
    test("the imported recipes are saved to storage", async () => {
      const existing = pasta();
      const incoming = [soup()];
      const { result } = renderRecipes([existing]);

      importRecipes(result, incoming);

      await waitFor(() =>
        expect(loadRecipes()).toStrictEqual([existing, ...incoming]),
      );
    });
  });

  describe("the other functions", () => {
    test("an imported recipe can be changed and deleted like any other", () => {
      const recipe = pasta();
      const { result } = renderRecipes();
      importRecipes(result, [recipe]);

      act(() => {
        result.current.updateRecipe({ ...recipe, title: "Uusi nimi" });
      });
      expect(result.current.recipes[0].title).toBe("Uusi nimi");

      act(() => {
        result.current.deleteRecipe(recipe.id);
      });
      expect(result.current.recipes).toStrictEqual([]);
    });

    test("adding a recipe still works after an import", () => {
      const { result } = renderRecipes();
      importRecipes(result, [pasta()]);

      act(() => {
        result.current.addRecipe({ title: "Uusi" });
      });

      expect(result.current.recipes).toHaveLength(2);
    });
  });
});
