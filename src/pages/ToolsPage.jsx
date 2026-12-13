import Card from '../components/ui/Card';
import ToolsPanel from '../components/tools/ToolsPanel';
import Version from '../components/ui/Version';
import { PopupUtils } from '../utils/popup-utils.js';
import classes from '../components/planner/Planner.module.css';

const PAGE_TITLE = 'Tools Page';
const HELP_BUTTON_ID = 'help_button';
const HELP_BUTTON_LABEL = 'Help';
const HELP_TOPIC = 'tools';
const CLEARFIX_CLASS = 'clearfix';
const STATUS_BAR_ID = 'statusbar';
const SPACER_CLASS = 'spacer_50';

function openToolsHelp() {
  PopupUtils().openPopup(HELP_TOPIC);
}

function ToolsPage() {
  return (
    <div>
      <section>
         <h1>{PAGE_TITLE}</h1>
        <Card>
           <ToolsPanel />

          <div className={classes.actions}>
             <button
               data-id={HELP_BUTTON_ID}
               type="button"
               data-help={HELP_TOPIC}
               onClick={openToolsHelp}
             >
               {HELP_BUTTON_LABEL}
             </button>
          </div>

           <div className={CLEARFIX_CLASS} />
        </Card>
      </section>
      <Card>
         <div id={STATUS_BAR_ID}>
           <Version />
         </div>
      </Card>
      <div className={SPACER_CLASS} />
    </div>
  );
}

export default ToolsPage;
