import Card from '../components/ui/Card';
import ToolsPanel from '../components/tools/ToolsPanel';
import Version from '../components/ui/Version';
import { PopupUtils } from '../utils/popup-utils.js';
import classes from '../components/planner/Planner.module.css';

function ToolsPage() {
                                          
  function openPopup() {
    PopupUtils().openPopup('tools');
  }

  return (
    <div>
      <section>
        <h1>Tools Page</h1>
        <Card>
          <ToolsPanel />  
               
          <div className={classes.actions}>
            <button data-id="help_button" type="button" data-help="tools" onClick={openPopup}> Help </button>
          </div>
          
          <div className="clearfix"></div>
        </Card>
      </section>
      <Card>
         <div id="statusbar">
           <Version/>
         </div>
      </Card>
      <div className="spacer_50"></div>
    </div>
  );
}

export default ToolsPage;
