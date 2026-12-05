import React from "react";
import Card from "../components/ui/Card";
import PlannerForm from "../components/planner/PlannerForm";
import PlannerAdvanced from "../components/planner/PlannerAdvanced";
import { Utils } from "../utils/utils.js";
import { PlannerUtils } from "../utils/planner-utils.js";
import { DateUtils } from "../utils/date-utils.js";
import classes from "../components/planner/Planner.module.css";

class PlannerPage extends React.Component {
	modified = false;

	constructor(props) {
		super(props);
		this.state = { active: "edit", tbl: "" };

		if (localStorage.getItem("current_plan")) {
			const storageData = JSON.parse(localStorage.getItem("current_plan"));
			this.modified = storageData.modified;
		}
	}

	togglePaneEdit = () => {
		this.setState({ active: "edit" });
	};

	togglePaneAdvanced = () => {
		this.setState({ active: "advanced" });
	};

	togglePaneResults = (tbl) => {
		this.setState({ active: "results", tbl: tbl });
	};

	setModified = (bln) => {
		let dtStr = "";

		if (bln !== null) {
			this.modified = bln;
			if (!bln) {
				dtStr = " at " + DateUtils().formatDateTimeLocale(new Date());
			}
		}

		const statusTxt = this.modified ? "Modified" : "Saved";
		PlannerUtils().setStatusText(statusTxt + dtStr);

		localStorage.setItem("current_plan", JSON.stringify({ modified: this.modified }));
	};

	render() {
		const scenario_name = PlannerUtils().getPlanName();

		return (
			<div>
				{this.state.active === "edit" && (
					<section id="edit_section">
						<PlannerForm togglePaneResults={this.togglePaneResults} togglePaneAdvanced={this.togglePaneAdvanced} setModified={this.setModified} />
					</section>
				)}

				{this.state.active === "results" && (
					<section id="results_section">
						<h1>{scenario_name}</h1>
						<Card>
							<div className="panelWide">
								<div
									id="results"
									className={classes.article}
									role="region"
									aria-label="Calculated plan results"
									dangerouslySetInnerHTML={{ __html: this.state.tbl }}
								/>

								<div className="spacer_50"></div>
								<div className={classes.actions}>
									<button type="button" onClick={this.togglePaneEdit}>
										Edit
									</button>
									<button type="button" onClick={PlannerUtils().viewDetails}>
										Details
									</button>
									<button type="button" onClick={Utils().exportCsv}>
										CSV
									</button>
									<button type="button" onClick={PlannerUtils().exportHtml}>
										HTML
									</button>
								</div>
								<div className="clearfix"></div>
							</div>
						</Card>
					</section>
				)}
				{this.state.active === "advanced" && (
					<section id="advanced_section">
						<h1>Plan Events</h1>
						<PlannerAdvanced togglePaneEdit={this.togglePaneEdit} setModified={this.setModified} />
					</section>
				)}
				<Card>
					<div id="statusbar" role="status" aria-live="polite">
						Ready
					</div>
				</Card>
				<div className="spacer_50"></div>
			</div>
		);
	}
}

export default PlannerPage;
