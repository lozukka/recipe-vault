export function TextField({
  id,
  label,
  value,
  onChange,
  error, // already turned into text, or undefined
  hint, // optional help text under the field
  type = "text",
  inputMode,
}) {
  const errorId = `${id}-error`;
  const hintId = `${id}-hint`;

  const describedBy =
    [hint && hintId, error && errorId].filter(Boolean).join(" ") || undefined;

  return (
    <div>
      <label htmlFor={id}>{label}</label>
      <input
        id={id}
        type={type}
        inputMode={inputMode}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        aria-invalid={Boolean(error)}
        aria-describedby={describedBy}
      />
      {hint && <p id={hintId}>{hint}</p>}
      {error && <p id={errorId}>{error}</p>}
    </div>
  );
}
