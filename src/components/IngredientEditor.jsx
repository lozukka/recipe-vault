import { UNITS } from "../constants";
import { strings } from "../strings";
import { addRow, removeRow, updateRow } from "../utils/draft";

const errorText = (field, code) =>
  code && (strings.errors.fields[field]?.[code] ?? strings.errors[code]);

export function IngredientEditor({
  legend, // the group's heading, e.g. strings.form.ingredients
  addLabel, // text of the add button
  rows, // the rows from the draft
  onChange, // called with the NEW list of rows
  errors = {}, // row errors, keyed by rowId
  withNote = false,
}) {
  const labels = withNote
    ? strings.form.modifiedRow
    : strings.form.ingredientRow;

  const changeField = (rowId, field, value) =>
    onChange(updateRow(rows, rowId, field, value));

  return (
    <fieldset>
      <legend>{legend}</legend>

      <ul>
        {rows.map((row, index) => {
          const n = index + 1; // row numbers start from 1 for people
          const rowErrors = errors[row.rowId] ?? {};

          const quantityErrorId = `${row.rowId}-quantity-error`;
          const nameErrorId = `${row.rowId}-name-error`;

          return (
            <li key={row.rowId}>
              <input
                type="text"
                inputMode="decimal"
                aria-label={labels.quantity(n)}
                value={row.quantity}
                onChange={(event) =>
                  changeField(row.rowId, "quantity", event.target.value)
                }
                aria-invalid={Boolean(rowErrors.quantity)}
                aria-describedby={
                  rowErrors.quantity ? quantityErrorId : undefined
                }
              />
              {rowErrors.quantity && (
                <p id={quantityErrorId}>
                  {errorText("quantity", rowErrors.quantity)}
                </p>
              )}

              <select
                aria-label={labels.unit(n)}
                value={row.unit}
                onChange={(event) =>
                  changeField(row.rowId, "unit", event.target.value)
                }
              >
                <option value="">{strings.form.noUnit}</option>
                {UNITS.map((unit) => (
                  <option key={unit} value={unit}>
                    {unit}
                  </option>
                ))}
              </select>

              <input
                type="text"
                aria-label={labels.name(n)}
                value={row.name}
                onChange={(event) =>
                  changeField(row.rowId, "name", event.target.value)
                }
                aria-invalid={Boolean(rowErrors.name)}
                aria-describedby={rowErrors.name ? nameErrorId : undefined}
              />
              {rowErrors.name && (
                <p id={nameErrorId}>{errorText("name", rowErrors.name)}</p>
              )}

              {withNote && (
                <input
                  type="text"
                  aria-label={labels.note(n)}
                  value={row.note}
                  onChange={(event) =>
                    changeField(row.rowId, "note", event.target.value)
                  }
                />
              )}

              <button
                type="button"
                aria-label={labels.remove(n)}
                onClick={() => onChange(removeRow(rows, row.rowId))}
              >
                {strings.form.remove}
              </button>
            </li>
          );
        })}
      </ul>

      <button type="button" onClick={() => onChange(addRow(rows, withNote))}>
        {addLabel}
      </button>
    </fieldset>
  );
}
