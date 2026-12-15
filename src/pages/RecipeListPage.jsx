import { useRecipes } from "../hooks/useRecipes";
import { RecipeCard } from "../components/RecipeCard";
import { strings } from "../strings";
import { Link, useSearchParams } from "react-router";
import { useState } from "react";
import { TextField } from "../components/TextField";
import { findRecipes, includeSelected, getAllTags } from "../utils/search";
import { TagFilter } from "../components/TagFilter";

export function RecipeListPage() {
  const { recipes } = useRecipes();
  const [searchParams, setSearchParams] = useSearchParams();

  const query = searchParams.get("q") ?? "";
  const [text, setText] = useState(query); // what the box shows

  const selectedTags = searchParams.getAll("tags");
  const tagChoices = includeSelected(getAllTags(recipes), selectedTags);
  const results = findRecipes(recipes, { query, tags: selectedTags });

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

  const toggleTag = (tag) => {
    setSearchParams(
      (previous) => {
        const next = new URLSearchParams(previous);
        // TODO 1: take the current tags out of `next`, add or remove `tag`,
        //         and write the new list back with append (see hints)
        const current = next.getAll("tags");
        const updated = current.includes(tag)
          ? current.filter((item) => item !== tag)
          : [...current, tag];

        next.delete("tags");
        updated.forEach((item) => next.append("tags", item));

        return next;
      },
      { replace: true },
    );
  };

  const clearFilters = () => {
    // TODO 2: empty the text, and remove both "q" and "tags" from the address
    setText("");
    setSearchParams(
      (previous) => {
        const next = new URLSearchParams(previous);
        next.delete("q");
        next.delete("tags");
        return next;
      },
      { replace: true },
    );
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
            <TagFilter
              tags={tagChoices}
              selected={selectedTags}
              onToggle={toggleTag}
            />
          </form>

          <p aria-live="polite">{strings.list.resultCount(results.length)}</p>

          {(query !== "" || selectedTags.length > 0) && (
            <button type="button" onClick={clearFilters}>
              {strings.list.clearFilters}
            </button>
          )}

          {results.length === 0 ? (
            <div>
              <p>{strings.list.noResults}</p>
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
