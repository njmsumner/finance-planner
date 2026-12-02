import { useState } from 'react';
import classes from '../components/planner/Planner.module.css';
import Card from '../components/ui/Card';
import Version from '../components/ui/Version';
import { importPlans } from '../utils/plan-import.js';

function ImportPage() {
  const [json, setJson] = useState('');
  const [message, setMessage] = useState('');
  const [hasError, setHasError] = useState(false);

  function handleImport() {
    try {
      const importedCount = importPlans(json);
      setHasError(false);
      setMessage(`Imported ${importedCount} ${importedCount === 1 ? 'plan' : 'plans'}.`);
    } catch (error) {
      setHasError(true);
      setMessage(error instanceof SyntaxError ? 'The pasted content is not valid JSON.' : error.message);
    }
  }

  return (
    <div>
      <section>
        <h1>Import Page</h1>
        <Card>
          <div className="panelWide">
            <div className={classes.article}>
              <label htmlFor="json">Saved plan JSON</label>
              <textarea
                id="json"
                rows="16"
                className={classes.wide}
                value={json}
                onChange={(event) => setJson(event.target.value)}
              />
            </div>
          </div>
          <div className={classes.actions}>
            <button data-id="import_button" type="button" data-help="import" onClick={handleImport}>
              Import
            </button>
          </div>
          {message && <p role={hasError ? 'alert' : 'status'}>{message}</p>}
          <div className="clearfix" />
        </Card>
      </section>
      <Card>
        <div id="statusbar"><Version /></div>
      </Card>
      <div className="spacer_50" />
    </div>
  );
}

export default ImportPage;

