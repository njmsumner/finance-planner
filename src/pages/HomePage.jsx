import React from 'react';
import Card from '../components/ui/Card';
import Version from '../components/ui/Version';
import Content from './Content';
import classes from '../components/planner/Planner.module.css';

function HomePage() {

  return (
    <div>
      <section>
        <h1>Home Page</h1>
        <Card>
          <div className="panelWide">
            <div className={classes.article}>
              <Content contentid="home1"/>
            </div>
          </div>

          <div className="clearfix"></div>
        </Card>
      </section>
      <Card>
         <div id="statusbar" >
           <Version/>
         </div>
      </Card>
      <div className="spacer_50"></div>
    </div>
  );
}

export default HomePage;
