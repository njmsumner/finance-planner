import { Navigate, Route, Routes } from 'react-router-dom';

import Layout from './components/layout/Layout';
import HomePage from './pages/HomePage';
import ImportPage from './pages/ImportPage';
import PlannerPage from './pages/PlannerPage';
import ResultsPage from './pages/ResultsPage';
import ScenariosPage from './pages/ScenariosPage';
import ToolsPage from './pages/ToolsPage';

const ROUTE_PATHS = {
  HOME: '/',
  PLANNER: '/planner',
  PLANS: '/plans',
  RESULTS: '/results',
  TOOLS: '/tools',
  IMPORT: '/import',
  FALLBACK: '*',
};

/**
 * Top-level application shell. It accepts no props and renders the route table
 * inside the shared layout.
 * @returns {JSX.Element} The application layout and configured routes.
 */
function App() {
  return (
    <Layout>
      <Routes>
        <Route path={ROUTE_PATHS.HOME} element={<HomePage />} />
        <Route path={ROUTE_PATHS.PLANNER} element={<PlannerPage />} />
        <Route path={ROUTE_PATHS.PLANS} element={<ScenariosPage />} />
        <Route path={ROUTE_PATHS.RESULTS} element={<ResultsPage />} />
        <Route path={ROUTE_PATHS.TOOLS} element={<ToolsPage />} />
        <Route path={ROUTE_PATHS.IMPORT} element={<ImportPage />} />
        <Route path={ROUTE_PATHS.FALLBACK} element={<Navigate to={ROUTE_PATHS.HOME} replace />} />
      </Routes>
    </Layout>
  );
}

export default App;
