import { useState } from "react";
import { useRecipes } from "../hooks/useRecipes";
import { strings } from "../strings";
import { Link } from "react-router";

export function BackupPage() {
  const { recipes } = useRecipes();
  const [message, setMessage] = useState("");

  const handleExport = () => {
    // TODO: createBackupFile(recipes), then downloadFile(filename, content),
    //       then setMessage with the status text for that filename
  };

  return (
    <main>
      <Link to="/">{strings.common.backToList}</Link>
      <h1>{strings.backup.title}</h1>

      <section>
        <h2>{strings.backup.exportHeading}</h2>
        <p>{strings.backup.exportInfo}</p>
        {/* TODO: the count text, or the note when there are no recipes */}
        <button
          type="button"
          onClick={handleExport}
          disabled={/* TODO */ false}
        >
          {strings.backup.exportButton}
        </button>
        <p role="status">{message}</p>
      </section>

      {/* the import section comes in 7d */}
    </main>
  );
}
