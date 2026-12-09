import { useState, useEffect, useRef } from "react";
import { TextField } from "./TextField";
import { IngredientEditor } from "./IngredientEditor";
import { strings } from "../strings";
import { validateDraft } from "../utils/validateDraft";
import { draftToFields } from "../utils/draft";
import { Link } from "react-router";

export function RecipeForm({
  createInitialDraft, // a function: React calls it once to get the starting draft
  heading,
  cancelTo,
  cancelLabel,
  onSave, // gets the converted fields
}) {
  const [draft, setDraft] = useState(createInitialDraft);
  const [failedSubmits, setFailedSubmits] = useState(0);
  const errors = failedSubmits > 0 ? validateDraft(draft) : {};
  // ...formRef, the focus effect and updateField exactly as they are now

  const formRef = useRef(null);

  useEffect(() => {
    if (failedSubmits === 0) return;
    formRef.current?.querySelector('[aria-invalid="true"]')?.focus();
  }, [failedSubmits]);

  const updateField = (name, value) =>
    setDraft((current) => ({ ...current, [name]: value }));

  const handleSubmit = (event) => {
    event.preventDefault();

    if (Object.keys(validateDraft(draft)).length > 0) {
      setFailedSubmits((count) => count + 1);
      return;
    }

    onSave(draftToFields(draft)); // the only line that changed
  };

  return (
    <main>
      <Link to={cancelTo}>{cancelLabel}</Link>
      <h1>{heading}</h1>

      <form ref={formRef} onSubmit={handleSubmit} noValidate>
        <TextField
          id={"title"}
          label={strings.form.title}
          value={draft.title}
          onChange={(value) => updateField("title", value)}
          error={errors.title && strings.errors[errors.title]}
        />
        <TextField
          id={"sourceURL"}
          label={strings.form.sourceURL}
          value={draft.sourceURL}
          onChange={(value) => updateField("sourceURL", value)}
          error={
            errors.sourceURL &&
            strings.errors.fields.sourceURL[errors.sourceURL]
          }
        />
        <TextField
          id={"sourceName"}
          label={strings.form.sourceName}
          value={draft.sourceName}
          onChange={(value) => updateField("sourceName", value)}
          error={errors.sourceName && strings.errors[errors.sourceName]}
        />
        <TextField
          id={"mealsQty"}
          label={strings.form.mealsQty}
          value={draft.mealsQty}
          onChange={(value) => updateField("mealsQty", value)}
          error={
            errors.mealsQty && strings.errors.fields.mealsQty[errors.mealsQty]
          }
        />
        <IngredientEditor
          legend={strings.form.ingredients}
          addLabel={strings.form.addIngredient}
          rows={draft.ingredients}
          onChange={(rows) => updateField("ingredients", rows)}
          errors={errors.ingredients}
        />
        <IngredientEditor
          legend={strings.form.modifiedIngredients}
          addLabel={strings.form.addModifiedIngredient}
          rows={draft.modifiedIngredients}
          onChange={(rows) => updateField("modifiedIngredients", rows)}
          errors={errors.modifiedIngredients}
          withNote={true}
        />
        <TextField
          id={"tags"}
          label={strings.form.tags}
          value={draft.tags}
          onChange={(value) => updateField("tags", value)}
          error={errors.tags && strings.errors[errors.tags]}
          hint={strings.form.hints.tags}
        />
        <button type="submit">{strings.form.save}</button>
      </form>
    </main>
  );
}
