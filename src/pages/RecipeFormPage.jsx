import { useNavigate } from "react-router";
import { useRecipes } from "../hooks/useRecipes";
import { createEmptyDraft } from "../utils/draft";
import { strings } from "../strings";
import { RecipeForm } from "../components/RecipeForm";

export function RecipeFormPage() {
  const navigate = useNavigate();
  const { addRecipe } = useRecipes();

  return (
    <RecipeForm
      createInitialDraft={createEmptyDraft}
      heading={strings.form.newTitle}
      cancelTo="/"
      cancelLabel={strings.common.backToList}
      onSave={(fields) => {
        const recipe = addRecipe(fields);
        navigate(`/recipes/${recipe.id}`);
      }}
    />
  );
}
