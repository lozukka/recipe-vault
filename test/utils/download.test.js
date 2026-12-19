import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { downloadFile } from "../../src/utils/download";

// downloadFile(filename, content, type) makes the browser save a text file:
// the content goes into a Blob, the Blob gets a temporary address, and an
// invisible link to that address is clicked. The address is released after a
// short wait, because some browsers (Safari on phones) cancel a download that
// loses its address in the same moment as the click.
//
// jsdom has no createObjectURL and does not really click links, so the tests
// replace both and look at how they were used.

const ADDRESS = "blob:fake-address";

let clicks;
let originalCreate;
let originalRevoke;

beforeEach(() => {
  originalCreate = URL.createObjectURL;
  originalRevoke = URL.revokeObjectURL;
  URL.createObjectURL = vi.fn(() => ADDRESS);
  URL.revokeObjectURL = vi.fn();

  // Remember what the link looked like at the moment it was clicked.
  clicks = [];
  vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(
    function () {
      clicks.push({
        href: this.href,
        download: this.download,
        attached: document.body.contains(this),
      });
    },
  );
});

afterEach(() => {
  URL.createObjectURL = originalCreate;
  URL.revokeObjectURL = originalRevoke;
  vi.restoreAllMocks();
  vi.useRealTimers();
});

const readBlob = (blob) =>
  new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = reject;
    reader.readAsText(blob);
  });

const madeBlob = () => URL.createObjectURL.mock.calls[0][0];

describe("downloadFile", () => {
  describe("the file", () => {
    test("is made from the content", async () => {
      downloadFile("recipes.json", '{"recipes": []}');

      expect(madeBlob()).toBeInstanceOf(Blob);
      expect(await readBlob(madeBlob())).toBe('{"recipes": []}');
    });

    test("keeps Finnish letters", async () => {
      downloadFile("recipes.json", "Äidin lihapullat, öljy, pääsiäinen");

      expect(await readBlob(madeBlob())).toBe(
        "Äidin lihapullat, öljy, pääsiäinen",
      );
    });

    test("is a JSON file unless another type is given", () => {
      downloadFile("recipes.json", "{}");

      expect(madeBlob().type).toBe("application/json");
    });

    test("can be another type", () => {
      downloadFile("notes.txt", "hello", "text/plain");

      expect(madeBlob().type).toBe("text/plain");
    });
  });

  describe("the link", () => {
    test("is clicked once", () => {
      downloadFile("recipes.json", "{}");

      expect(clicks).toHaveLength(1);
    });

    test("points at the temporary address", () => {
      downloadFile("recipes.json", "{}");

      expect(clicks[0].href).toBe(ADDRESS);
    });

    test("has the filename, so the browser saves it with that name", () => {
      downloadFile("reseptiholvi-2026-12-17.json", "{}");

      expect(clicks[0].download).toBe("reseptiholvi-2026-12-17.json");
    });

    test("is in the page when it is clicked", () => {
      downloadFile("recipes.json", "{}");

      expect(clicks[0].attached).toBe(true);
    });

    test("is removed from the page afterwards", () => {
      downloadFile("recipes.json", "{}");

      expect(document.querySelector("a[download]")).toBeNull();
    });
  });

  describe("releasing the temporary address", () => {
    test("does not happen at the same moment as the click", () => {
      vi.useFakeTimers();

      downloadFile("recipes.json", "{}");

      expect(URL.revokeObjectURL).not.toHaveBeenCalled();
    });

    test("happens after a short wait", () => {
      vi.useFakeTimers();

      downloadFile("recipes.json", "{}");
      vi.advanceTimersByTime(1000);

      expect(URL.revokeObjectURL).toHaveBeenCalledTimes(1);
      expect(URL.revokeObjectURL).toHaveBeenCalledWith(ADDRESS);
    });
  });
});
