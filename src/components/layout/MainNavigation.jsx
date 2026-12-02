import { NavLink } from 'react-router-dom';
import classes from './MainNavigation.module.css';

const navigationItems = [
  { label: 'Home', to: '/' },
  { label: 'Planner', to: '/planner', id: 'menu_planner' },
  { label: 'Results', to: '/results' },
  { label: 'Plans', to: '/plans' },
  { label: 'Tools', to: '/tools' },
];

function MainNavigation() {
  return (
    <header className={classes.header}>
      <NavLink to="/" aria-label="Finance Planner home">
        <span className={classes.logo}>Finance Planner</span>
      </NavLink>
      <nav aria-label="Main navigation">
        <ul>
          {navigationItems.map(({ id, label, to }) => (
            <li key={to}>
              <NavLink
                id={id}
                to={to}
                end={to === '/'}
                className={({ isActive }) => (isActive ? classes.active : undefined)}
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
