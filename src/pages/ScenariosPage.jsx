import Card from '../components/ui/Card';
import Scenarios from '../components/planner/Scenarios';

function ScenariosPage() {

  return (
    <div>
      <section>
        <h1>Saved Plans</h1>
        <Card>
            <Scenarios/>
        </Card>
        <Card>
           <div id="statusbar">Ready</div>
        </Card>
      </section>
      <div className="spacer_50"></div>
    </div>
  );
}

export default ScenariosPage;
