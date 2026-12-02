import { Navigate, Route, Routes } from 'react-router-dom';

import HomePage from './pages/HomePage';
import PlannerPage from './pages/PlannerPage';
import ImportPage from './pages/ImportPage';
import ResultsPage from './pages/ResultsPage';
import ScenariosPage from './pages/ScenariosPage';
import ToolsPage from './pages/ToolsPage';
import Layout from './components/layout/Layout';

function App() {
  return (
    <Layout>
      <Routes>
        <Route path="/" element={<HomePage />} />
        <Route path="/planner" element={<PlannerPage />} />
        <Route path="/plans" element={<ScenariosPage />} />
        <Route path="/results" element={<ResultsPage />} />
        <Route path="/tools" element={<ToolsPage />} />
        <Route path="/import" element={<ImportPage />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Layout>
  );
}

export default App;
