import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Route, Routes } from "react-router";
import { BackupPage } from "../../src/pages/BackupPage";
import { RecipeListPage } from "../../src/pages/RecipeListPage";
import { RecipesProvider } from "../../src/context/RecipesProvider";
import { downloadFile } from "../../src/utils/download";
import { parseBackup } from "../../src/utils/backup";
import { createRecipe } from "../../src/utils/recipe";
import { saveRecipes } from "../../src/utils/storage";
import { STORAGE_VERSION } from "../../src/constants";
import { strings } from "../../src/strings";

// Strings these tests expect to exist in strings.js:
//   strings.common.backToList
//   strings.list.backup                 the link on the list page ("Varmuuskopio")
//   strings.backup.title                the page's h1
//   strings.backup.exportHeading        the export section's h2
//   strings.backup.exportButton         the button
//   strings.backup.exportCount(count)   "12 reseptiä viedään"
//   strings.backup.exportEmpty          the note shown when there is nothing to export
//   strings.backup.exported(filename)   the status message after a download

// The real downloadFile needs a browser, so the page's tests replace it with a
// fake and look at what the page asked it to download.
vi.mock("../../src/utils/download", () => ({ downloadFile: vi.fn() }));

beforeEach(() => {
  localStorage.clear();
  vi.clearAllMocks();
  // Only the date is fake, so the filename is predictable and nothing else changes.
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(new Date("2026-12-17T12:00:00.000Z"));
});

afterEach(() => {
  vi.useRealTimers();
});

const FILENAME = "reseptiholvi-2026-12-17.json";

const pasta = () =>
  createRecipe({
    title: "Pasta",
    tags: ["pasta"],
    ingredients: [{ quantity: 2, unit: "dl", name: "kermaa" }],
  });
const soup = () => createRecipe({ title: "Keitto" });

const renderBackup = (recipes) => {
  saveRecipes(recipes);
  const user = userEvent.setup();

  render(
    <MemoryRouter initialEntries={["/backup"]}>
      <RecipesProvider>
        <Routes>
          <Route path="/" element={<RecipeListPage />} />
          <Route path="/backup" element={<BackupPage />} />
        </Routes>
      </RecipesProvider>
    </MemoryRouter>,
  );

  return { user };
};

const exportButton = () =>
  screen.getByRole("button", { name: strings.backup.exportButton });

describe("BackupPage: export", () => {
  describe("the page", () => {
    test("has a heading, an export section and a link back to the list", () => {
      renderBackup([pasta()]);

      expect(
        screen.getByRole("heading", { level: 1, name: strings.backup.title }),
      ).toBeInTheDocument();
      expect(
        screen.getByRole("heading", {
          level: 2,
          name: strings.backup.exportHeading,
        }),
      ).toBeInTheDocument();
      expect(
        screen.getByRole("link", { name: strings.common.backToList }),
      ).toHaveAttribute("href", "/");
    });

    test("with recipes, the button is enabled and says how many will be saved", () => {
      renderBackup([pasta(), soup()]);

      expect(exportButton()).toBeEnabled();
      expect(
        screen.getByText(strings.backup.exportCount(2)),
      ).toBeInTheDocument();
      expect(
        screen.queryByText(strings.backup.exportEmpty),
      ).not.toBeInTheDocument();
    });

    test("with no recipes, the button is disabled and a note says why", () => {
      renderBackup([]);

      expect(exportButton()).toBeDisabled();
      expect(screen.getByText(strings.backup.exportEmpty)).toBeInTheDocument();
      expect(
        screen.queryByText(strings.backup.exportCount(0)),
      ).not.toBeInTheDocument();
    });

    test("nothing has been downloaded or announced before the button is pressed", () => {
      renderBackup([pasta()]);

      expect(downloadFile).not.toHaveBeenCalled();
      expect(screen.getByRole("status")).toBeEmptyDOMElement();
    });
  });

  describe("pressing the button", () => {
    test("downloads one file, named with today's date", async () => {
      const { user } = renderBackup([pasta()]);

      await user.click(exportButton());

      expect(downloadFile).toHaveBeenCalledTimes(1);
      expect(downloadFile.mock.calls[0][0]).toBe(FILENAME);
    });

    test("the file has the stored format, with every recipe in it", async () => {
      const recipes = [pasta(), soup()];
      const { user } = renderBackup(recipes);

      await user.click(exportButton());

      const content = downloadFile.mock.calls[0][1];
      expect(JSON.parse(content)).toStrictEqual({
        version: STORAGE_VERSION,
        recipes,
      });
    });

    test("the file can be read back by the import, and gives the same recipes", async () => {
      const recipes = [pasta(), soup()];
      const { user } = renderBackup(recipes);

      await user.click(exportButton());

      const content = downloadFile.mock.calls[0][1];
      expect(parseBackup(content)).toStrictEqual({ ok: true, recipes });
    });

    test("says which file was downloaded, in a status message", async () => {
      const { user } = renderBackup([pasta()]);

      await user.click(exportButton());

      expect(screen.getByRole("status")).toHaveTextContent(
        strings.backup.exported(FILENAME),
      );
    });

    test("can be pressed again", async () => {
      const { user } = renderBackup([pasta()]);

      await user.click(exportButton());
      await user.click(exportButton());

      expect(downloadFile).toHaveBeenCalledTimes(2);
    });

    test("a disabled button downloads nothing", async () => {
      const { user } = renderBackup([]);

      await user.click(exportButton());

      expect(downloadFile).not.toHaveBeenCalled();
    });
  });
});

describe("the link to the backup page on the list page", () => {
  const renderList = (recipes) => {
    saveRecipes(recipes);

    render(
      <MemoryRouter initialEntries={["/"]}>
        <RecipesProvider>
          <Routes>
            <Route path="/" element={<RecipeListPage />} />
          </Routes>
        </RecipesProvider>
      </MemoryRouter>,
    );
  };

  test("is there when there are recipes", () => {
    renderList([pasta()]);

    expect(
      screen.getByRole("link", { name: strings.list.backup }),
    ).toHaveAttribute("href", "/backup");
  });

  test("is there when there are no recipes, so a backup can be restored into an empty app", () => {
    renderList([]);

    expect(
      screen.getByRole("link", { name: strings.list.backup }),
    ).toHaveAttribute("href", "/backup");
  });
});
