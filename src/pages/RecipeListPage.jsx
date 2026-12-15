import { useRecipes } from "../hooks/useRecipes";
import { RecipeCard } from "../components/RecipeCard";
import { strings } from "../strings";
import { Link, useSearchParams } from "react-router";
import { useState } from "react";
import { TextField } from "../components/TextField";
import { findRecipes } from "../utils/search";

export function RecipeListPage() {
  const { recipes } = useRecipes();
  const [searchParams, setSearchParams] = useSearchParams();

  const query = searchParams.get("q") ?? "";
  const [text, setText] = useState(query); // what the box shows

  const results = findRecipes(recipes, { query });

  const changeQuery = (value) => {
    setText(value);
    setSearchParams(
      (previous) => {
        const next = new URLSearchParams(previous); // a copy
        if (value.trim()) next.set("q", value);
        else next.delete("q"); // a blank search leaves no "?q="
        return next;
      },
      { replace: true },
    );
  };

  const clearSearch = () => {
    setText("");
    setSearchParams("");
  };

  return (
    <main>
      <h1>{strings.list.title}</h1>
      <Link to="/recipes/new">{strings.list.newRecipe}</Link>

      {recipes.length === 0 ? (
        <p>{strings.list.empty}</p>
      ) : (
        <>
          <form role="search" onSubmit={(event) => event.preventDefault()}>
            <TextField
              id="search"
              type="search"
              label={strings.list.search}
              value={text}
              onChange={changeQuery}
            />
          </form>

          <p aria-live="polite">{strings.list.resultCount(results.length)}</p>

          {results.length === 0 ? (
            <div>
              <p>{strings.list.noResults}</p>
              <button type="button" onClick={clearSearch}>
                {strings.list.clearSearch}
              </button>
            </div>
          ) : (
            <ul>
              {results.map((recipe) => (
                <li key={recipe.id}>
                  <RecipeCard recipe={recipe} />
                </li>
              ))}
            </ul>
          )}
        </>
      )}
    </main>
  );
}
