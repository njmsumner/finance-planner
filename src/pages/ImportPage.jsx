import { useState } from 'react';
import classes from '../components/planner/Planner.module.css';
import Card from '../components/ui/Card';
import Version from '../components/ui/Version';
import { importPlans, previewPlanImport } from '../utils/plan-import.js';

const EXAMPLE_JSON = JSON.stringify(
  [
    {
      user: { safe_name: 'ExamplePlan', scenario_name: 'Example Plan' },
      account1: { balance: 1000 },
    },
  ],
  null,
  2,
);
const UNKNOWN_IMPORT_ERROR_MESSAGE = 'Unable to import saved plans.';

function getImportErrorMessage(error) {
  if (error instanceof SyntaxError) return 'The pasted content is not valid JSON.';
  if (error instanceof Error && error.message.trim()) return error.message;
  return UNKNOWN_IMPORT_ERROR_MESSAGE;
}

function ImportPage() {
  const [json, setJson] = useState('');
  const [preview, setPreview] = useState(null);
  const [message, setMessage] = useState('');
  const [hasError, setHasError] = useState(false);

  function handleJsonChange(event) {
    setJson(event.target.value);
    setPreview(null);
    setMessage('');
    setHasError(false);
  }

  function handlePreview() {
    try {
      const result = previewPlanImport(json);
      setPreview(result);
      const issueCount = result.issues.length;
      if (issueCount > 0) {
        setHasError(true);
        const payloadIssue = result.issues.find((issue) => issue.record === null);
        setMessage(
          payloadIssue?.message ??
            `Preview found ${issueCount} ${issueCount === 1 ? 'issue' : 'issues'}. No plans were imported.`,
        );
      } else {
        setHasError(false);
        setMessage(
          `Preview ready: ${result.plans.length} ${result.plans.length === 1 ? 'plan' : 'plans'} can be imported. No saved plans have changed.`,
        );
      }
    } catch (error) {
      setPreview(null);
      setHasError(true);
      setMessage(getImportErrorMessage(error));
    }
  }

  function handleImport() {
    try {
      const importedCount = importPlans(json);
      setPreview(null);
      setHasError(false);
      setMessage(`Imported ${importedCount} ${importedCount === 1 ? 'plan' : 'plans'}.`);
    } catch (error) {
      setHasError(true);
      setMessage(getImportErrorMessage(error));
      try {
        setPreview(previewPlanImport(json));
      } catch {
        setPreview(null);
      }
    }
  }

  function useExample() {
    setJson(EXAMPLE_JSON);
    setPreview(null);
    setMessage('');
    setHasError(false);
  }

  return (
    <div>
      <section>
        <h1>Import Page</h1>
        <Card>
          <div className='panelWide'>
            <div className={classes.article}>
              <label className={classes.jsonLabel} htmlFor='json'>
                Saved plan JSON
              </label>
              <textarea id='json' rows='16' className={classes.wide} value={json} onChange={handleJsonChange} />
              <details>
                <summary>JSON shape and example</summary>
                <p>
                  Import one plan object or an array of plans. Each plan must be a JSON object with a non-empty
                  <code> user.safe_name</code>. The name creates its <code>cfg_&lt;safe_name&gt;</code> storage key.
                  Duplicate <code>cfg_&lt;safe_name&gt;</code> keys (matching names exactly) within the import and keys
                  already saved are rejected; existing plans are never overwritten.
                </p>
                <pre>{EXAMPLE_JSON}</pre>
                <button type='button' onClick={useExample}>
                  Use example
                </button>
              </details>
            </div>
          </div>
          <div className={classes.actions}>
            <button type='button' onClick={handlePreview}>
              Preview import
            </button>
            <button
              data-id='import_button'
              type='button'
              data-help='import'
              onClick={handleImport}
              disabled={!preview?.canImport}
            >
              Import plans
            </button>
          </div>
          <div className='clearfix' />
          {preview && (
            <section className={classes.article} aria-labelledby='import-preview-heading'>
              <h2 id='import-preview-heading'>Import preview</h2>
              <p>
                Preview: {preview.recordCount} records; {preview.invalidRecordCount} invalid record
                {preview.invalidRecordCount === 1 ? '' : 's'}.
                {preview.canImport ? ' No saved plans have changed.' : ' Resolve all issues before importing.'}
              </p>
              {preview.plans.length > 0 && (
                <div>
                  <h3>Plans found</h3>
                  <ul>
                    {preview.plans.map((plan, index) => (
                      <li key={`${plan.user.safe_name}-${index}`}>
                        {plan.user.safe_name}
                        {typeof plan.user.scenario_name === 'string' ? ` — ${plan.user.scenario_name}` : ''}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
              {preview.issues.length > 0 && (
                <div>
                  <h3>Issues to fix</h3>
                  <ul aria-label='Import validation issues'>
                    {preview.issues.map((issue, index) => (
                      <li key={`${issue.record ?? 'payload'}-${index}`}>
                        {issue.record === null ? '' : `Record ${issue.record}: `}
                        {issue.message}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </section>
          )}
          {message && (
            <p
              className={classes.article}
              role={hasError ? 'alert' : 'status'}
              aria-live={hasError ? 'assertive' : 'polite'}
            >
              {message}
            </p>
          )}
        </Card>
      </section>
      <Card>
        <div id='statusbar'>
          <Version />
        </div>
      </Card>
      <div className='spacer_50' />
    </div>
  );
}

export default ImportPage;
