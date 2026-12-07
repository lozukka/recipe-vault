import { describe, expect, test } from "vitest";
import { addRow, removeRow, updateRow } from "../../src/utils/draft";

// The form's ingredient rows are a plain list of draft rows.
// These helpers take a list and return a NEW list, and never change the old one.
// Every list in these tests is frozen, so changing it in place would throw.

const row = (rowId, overrides = {}) =>
  Object.freeze({
    rowId,
    quantity: "",
    unit: "",
    name: "",
    ...overrides,
  });

const rowsOf = (...rows) => Object.freeze(rows);

describe("addRow", () => {
  test("adds an empty row at the end", () => {
    const rows = rowsOf(row("a", { name: "kermaa" }));

    const result = addRow(rows);

    expect(result).toHaveLength(2);
    expect(result[1]).toStrictEqual({
      rowId: expect.any(String),
      quantity: "",
      unit: "",
      name: "",
    });
  });

  test("keeps the rows that were already there, in order", () => {
    const rows = rowsOf(row("a"), row("b"));

    const result = addRow(rows);

    expect(result[0]).toBe(rows[0]);
    expect(result[1]).toBe(rows[1]);
  });

  test("works on an empty list", () => {
    expect(addRow(rowsOf())).toHaveLength(1);
  });

  test("can add a row with a note, for modified ingredients", () => {
    const result = addRow(rowsOf(), true);

    expect(result[0]).toStrictEqual({
      rowId: expect.any(String),
      quantity: "",
      unit: "",
      name: "",
      note: "",
    });
  });

  test("the new row gets an id that no other row has", () => {
    const rows = rowsOf(row("a"), row("b"));

    const result = addRow(rows);

    expect(["a", "b"]).not.toContain(result[2].rowId);
  });

  test("does not change the old list", () => {
    const rows = rowsOf(row("a"));

    addRow(rows);

    expect(rows).toHaveLength(1);
  });
});

describe("removeRow", () => {
  test("removes the row with the given id and keeps the others in order", () => {
    const rows = rowsOf(row("a"), row("b"), row("c"));

    const result = removeRow(rows, "b");

    expect(result.map((item) => item.rowId)).toStrictEqual(["a", "c"]);
  });

  test("can remove the only row", () => {
    expect(removeRow(rowsOf(row("a")), "a")).toStrictEqual([]);
  });

  test("an id that does not exist leaves the list unchanged", () => {
    const rows = rowsOf(row("a"), row("b"));

    expect(removeRow(rows, "nope")).toStrictEqual(rows);
  });

  test("does not change the old list", () => {
    const rows = rowsOf(row("a"), row("b"));

    removeRow(rows, "a");

    expect(rows).toHaveLength(2);
  });
});

describe("updateRow", () => {
  test("changes one field of the row with the given id", () => {
    const rows = rowsOf(row("a", { name: "kerma" }), row("b"));

    const result = updateRow(rows, "a", "quantity", "2");

    expect(result[0]).toStrictEqual({
      rowId: "a",
      quantity: "2",
      unit: "",
      name: "kerma",
    });
  });

  test("the other rows are not touched", () => {
    const rows = rowsOf(row("a"), row("b"), row("c"));

    const result = updateRow(rows, "b", "name", "suolaa");

    expect(result[0]).toBe(rows[0]);
    expect(result[2]).toBe(rows[2]);
  });

  test("keeps the order of the rows", () => {
    const rows = rowsOf(row("a"), row("b"), row("c"));

    const result = updateRow(rows, "b", "name", "x");

    expect(result.map((item) => item.rowId)).toStrictEqual(["a", "b", "c"]);
  });

  test("can change the note of a modified row", () => {
    const rows = rowsOf(row("a", { note: "" }));

    const result = updateRow(rows, "a", "note", "lisäys");

    expect(result[0].note).toBe("lisäys");
  });

  test("an id that does not exist leaves the list unchanged", () => {
    const rows = rowsOf(row("a"), row("b"));

    expect(updateRow(rows, "nope", "name", "x")).toStrictEqual(rows);
  });

  test("does not change the old list or the old row", () => {
    const original = row("a", { name: "kerma" });
    const rows = rowsOf(original);

    updateRow(rows, "a", "name", "maitoa");

    expect(rows[0]).toBe(original);
    expect(original.name).toBe("kerma");
  });
});
