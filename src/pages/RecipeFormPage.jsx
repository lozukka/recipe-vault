import { useState } from "react";
import { Link, useNavigate } from "react-router";
import { useRecipes } from "../hooks/useRecipes";
import { createEmptyDraft, draftToFields } from "../utils/draft";
import { validateDraft } from "../utils/validateDraft";
import { strings } from "../strings";
import { TextField } from "../components/TextField";
import { IngredientEditor } from "../components/IngredientEditor";

export function RecipeFormPage() {
  const navigate = useNavigate();
  const { addRecipe } = useRecipes();

  // The draft starts empty. Passing the function (no parentheses) lets React
  // call it once, on the first render.
  const [draft, setDraft] = useState(createEmptyDraft);
  const [errors, setErrors] = useState({});
  const updateField = (name, value) =>
    setDraft((current) => ({ ...current, [name]: value }));

  const handleSubmit = (event) => {
    event.preventDefault();

    const newErrors = validateDraft(draft);
    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      return;
    }

    const fields = draftToFields(draft);
    const recipe = addRecipe(fields);
    navigate(`/recipes/${recipe.id}`);
  };

  return (
    <main>
      <Link to="/">{strings.common.backToList}</Link>
      <h1>{strings.form.newTitle}</h1>

      <form onSubmit={handleSubmit} noValidate>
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
