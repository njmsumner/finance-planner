import ConfirmationDialog from '../ui/ConfirmationDialog';
import Popup from '../ui/Popup';
import classes from './Layout.module.css';
import MainNavigation from './MainNavigation';

const POPUP_TITLE = 'Popup Title';

function Layout({ children = null }) {
  return (
    <div>
      <MainNavigation />
      <main className={classes.main}>{children}</main>
      <Popup title={POPUP_TITLE} />
      <ConfirmationDialog />
    </div>
  );
}

export default Layout;
