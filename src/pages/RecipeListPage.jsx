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
  const sort =
    searchParams.get("sort") === "lastCooked" ? "lastCooked" : "title";
  const results = findRecipes(recipes, { query, tags: selectedTags, sort });

  const updateAddress = (change) => {
    setSearchParams(
      (previous) => {
        const next = new URLSearchParams(previous);
        change(next);
        return next;
      },
      { replace: true },
    );
  };

  const changeQuery = (value) => {
    setText(value);
    updateAddress((next) => {
      if (value.trim()) next.set("q", value);
      else next.delete("q"); // a blank search leaves no "?q="
    });
  };

  const toggleTag = (tag) => {
    updateAddress((next) => {
      const current = next.getAll("tags");
      const updated = current.includes(tag)
        ? current.filter((item) => item !== tag) // selected: remove it
        : [...current, tag]; // not selected: add it

      next.delete("tags"); // remove every "tags" entry...
      updated.forEach((item) => next.append("tags", item)); // ...write the list back
    });
  };

  const toggleSort = () => {
    updateAddress((next) => {
      if (sort === "lastCooked") next.delete("sort");
      else next.set("sort", "lastCooked");
    });
  };

  const clearFilters = () => {
    setText("");
    updateAddress((next) => {
      next.delete("q");
      next.delete("tags");
    });
  };

  return (
    <main>
      <h1>{strings.list.title}</h1>
      <Link to="/recipes/new">{strings.list.newRecipe}</Link>
      <Link to="/backup">{strings.list.backup}</Link>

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
            <label>
              <input
                type="checkbox"
                checked={sort === "lastCooked"}
                onChange={toggleSort}
              />
              {strings.list.sortByLastCooked}
            </label>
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
