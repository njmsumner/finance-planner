import MainNavigation from './MainNavigation';
import Popup from '../ui/Popup';
import classes from './Layout.module.css';

const POPUP_TITLE = 'Popup Title';

function Layout({ children = null }) {
  return (
    <div>
      <MainNavigation />
      <main className={classes.main}>{children}</main>
      <Popup title={POPUP_TITLE} />
    </div>
  );
}

export default Layout;
