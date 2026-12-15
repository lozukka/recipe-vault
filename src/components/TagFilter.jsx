import { strings } from "../strings";

export function TagFilter({ tags, selected, onToggle }) {
  // tags: [{ tag, count }], selected: ["pasta"], onToggle: called with a tag
  if (tags.length === 0) return null;

  return (
    <fieldset>
      <legend>{strings.list.filterByTag}</legend>
      <div>
        {tags.map(({ tag, count }) => (
          <button
            key={tag}
            type="button"
            aria-pressed={selected.includes(tag)}
            onClick={() => onToggle(tag)}
          >
            #{tag} ({count})
          </button>
        ))}
      </div>
    </fieldset>
  );
}
