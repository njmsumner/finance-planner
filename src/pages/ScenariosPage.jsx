import { useNavigate } from 'react-router-dom';
import Card from '../components/ui/Card';
import Scenarios from '../components/planner/Scenarios';

const PAGE_TITLE = 'Saved Plans';
const READY_STATUS = 'Ready';

function ScenariosPage() {
  const navigate = useNavigate();

  return (
    <section>
      <h1>{PAGE_TITLE}</h1>
      <Card>
        <Scenarios onImport={() => navigate('/import')} />
      </Card>
      <Card>
        <div id="statusbar" role="status" aria-live="polite">
          {READY_STATUS}
        </div>
      </Card>
      <div className="spacer_50" />
    </section>
  );
}

export default ScenariosPage;
