import Card from "../components/ui/Card";
import { Utils } from "../utils/utils.js";
import { PlannerUtils } from "../utils/planner-utils.js";
import classes from "../components/planner/Planner.module.css";

function ResultsPage() {
	let html = "Results not calculated";
	let statusTxt = "Ready";
	let hideStatusCls = "";

	const results_html = localStorage.getItem("results_html");
	if (results_html) {
		html = results_html;

		const data_end = JSON.parse(localStorage.getItem("data_end"));
		if (localStorage.getItem("data_end")) {
			const failedMsg = data_end.failedMsg;
			statusTxt = failedMsg === "" ? "Success" : "Failed: " + failedMsg;
		}
	} else {
		hideStatusCls = "hide";
	}

	const scenario_name = PlannerUtils().getPlanName();

	function gotoPlanner() {
		document.getElementById("menu_planner").click();
	}

	return (
		<div>
			<section id="results_section">
				<h1>{scenario_name}</h1>
				<Card>
					<div className="panelWide">
						<div id="results" className={classes.article} dangerouslySetInnerHTML={{ __html: html }} />

						<div className="spacer_50"></div>
						<div className={classes.actions}>
							<button type="button" onClick={gotoPlanner}>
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

			<div className={hideStatusCls}>
				<Card>
					<div id="statusbar">{statusTxt}</div>
				</Card>
			</div>

			<div className="spacer_50"></div>
		</div>
	);
}

export default ResultsPage;
