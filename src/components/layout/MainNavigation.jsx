import { NavLink } from 'react-router-dom';
import classes from './MainNavigation.module.css';

const HOME_ROUTE = '/';
const HOME_LINK_ARIA_LABEL = 'Finance Planner home';
const MAIN_NAVIGATION_ARIA_LABEL = 'Main navigation';

const navigationItems = [
  { label: 'Home', to: HOME_ROUTE },
  { label: 'Planner', to: '/planner', id: 'menu_planner' },
  { label: 'Results', to: '/results' },
  { label: 'Plans', to: '/plans' },
  { label: 'Tools', to: '/tools' },
];

function getNavigationClassName({ isActive }) {
  return isActive ? classes.active : undefined;
}

function MainNavigation() {
  return (
    <header className={classes.header}>
      <NavLink to={HOME_ROUTE} aria-label={HOME_LINK_ARIA_LABEL}>
        <span className={classes.logo}>Finance Planner</span>
      </NavLink>
      <nav aria-label={MAIN_NAVIGATION_ARIA_LABEL}>
        <ul>
          {navigationItems.map(({ id, label, to }) => (
            <li key={to}>
              <NavLink
                id={id}
                to={to}
                end={to === HOME_ROUTE}
                className={getNavigationClassName}
              >
                {label}
              </NavLink>
            </li>
          ))}
        </ul>
      </nav>
    </header>
  );
}

export default MainNavigation;
