import { Link, useParams } from "react-router";
import { strings } from "../strings";
import { useRecipes } from "../hooks/useRecipes";
import { useNavigate } from "react-router";
import { editRecipe } from "../utils/recipe";
import { RecipeForm } from "../components/RecipeForm";
import { recipeToDraft } from "../utils/draft";

export function RecipeEditPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { recipes, updateRecipe } = useRecipes();

  const recipe = recipes.find((item) => item.id === id);

  if (!recipe) {
    return (
      <main>
        <p>{strings.detail.notFound}</p>
        <Link to="/">{strings.common.backToList}</Link>
      </main>
    );
  }

  return (
    <RecipeForm
      key={recipe.id}
      createInitialDraft={() => recipeToDraft(recipe)}
      heading={strings.form.editTitle}
      cancelTo={`/recipes/${recipe.id}`}
      cancelLabel={strings.form.cancel}
      onSave={(fields) => {
        updateRecipe(editRecipe(recipe, fields));
        navigate(`/recipes/${recipe.id}`);
      }}
    />
  );
}
