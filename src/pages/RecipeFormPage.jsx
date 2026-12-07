import { useState } from "react";
import { Link, useNavigate } from "react-router";
import { useRecipes } from "../hooks/useRecipes";
import { createEmptyDraft, draftToFields } from "../utils/draft";
import { validateDraft } from "../utils/validateDraft";
import { strings } from "../strings";

export function RecipeFormPage() {
  const navigate = useNavigate();
  const { addRecipe } = useRecipes();

  // The draft starts empty. Passing the function (no parentheses) lets React
  // call it once, on the first render.
  const [draft, setDraft] = useState(createEmptyDraft);
  const [errors, setErrors] = useState({});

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
        <label htmlFor="title">{strings.form.title}</label>
        <input
          id="title"
          type="text"
          value={draft.title}
          onChange={(event) => {
            setDraft({ ...draft, title: event.target.value });
          }}
          aria-invalid={Boolean(errors.title)}
          aria-describedby={errors.title ? "title-error" : undefined}
        />
        {errors.title && <p id="title-error">{strings.errors[errors.title]}</p>}

        <button type="submit">{strings.form.save}</button>
      </form>
    </main>
  );
}
