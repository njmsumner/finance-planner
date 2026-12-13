import { PlannerUtils } from '../../utils/planner-utils.js';
import classes from '../planner/Planner.module.css';

const PANEL_ID = 'context_help_panel';
const CLOSE_BUTTON_ID = 'close_button';
const CLOSE_BUTTON_TITLE = 'Close Button';
const CLOSE_BUTTON_TEXT = ' X ';
const PANEL_HEADING = 'Context Help';
const DEFAULT_HELP_MESSAGE = 'Hover over an item for more info... ';
const HELP_CONTENT_ID = 'context_help';
const closeContextHelp = PlannerUtils().closeContextHelp;

function HelpPanel() {
  return (
    <div className="panelitem hide" id={PANEL_ID} data-help="help">
      <div className={classes.actions}>
        <button
          data-id={CLOSE_BUTTON_ID}
          data-title={CLOSE_BUTTON_TITLE}
          type="button"
          onClick={closeContextHelp}
        >
          {CLOSE_BUTTON_TEXT}
        </button>
      </div>
      <h3>{PANEL_HEADING}</h3>
      <div className={classes.context_help_container}>
        <div id={HELP_CONTENT_ID}>{DEFAULT_HELP_MESSAGE}</div>
      </div>
    </div>
  );
}

export default HelpPanel;
