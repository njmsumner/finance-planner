import React from 'react';
import { PlannerUtils } from '../../utils/planner-utils.js';
import classes from '../planner/Planner.module.css';

class HelpPanel extends React.Component {
  
  render() {

    return (
      <div className="panelitem hide" id="context_help_panel" data-help="help">
        <div className={classes.actions}>
          <button data-id="close_button" data-title="Close Button" type="button" onClick={PlannerUtils().closeContextHelp}> X </button>
        </div>
        <h3>Context Help</h3>
        <div className={classes.context_help_container}>
            <div id="context_help">Hover over an item for more info... </div>
        </div>
      </div>
    );
  }

}

export default HelpPanel;
