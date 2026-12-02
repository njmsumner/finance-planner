import MainNavigation from './MainNavigation';
import Popup from '../ui/Popup';
import classes from './Layout.module.css';

function Layout(props) {
  return (
    <div>
      <MainNavigation />
      <main className={classes.main}>{props.children}</main>
      <Popup title="Popup Title"></Popup>
    </div>
  );
}

export default Layout;
