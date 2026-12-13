import React from 'react';
import Card from '../components/ui/Card';
import Version from '../components/ui/Version';
import Content from './Content';
import classes from '../components/planner/Planner.module.css';

function HomePage() {
  return (
    <>
      <section>
        <h1>Finance Planner</h1>
        <Card>
          <div className="panelWide">
            <div className={classes.article}>
              <Content contentid="home1"/>
            </div>
          </div>

          <div className="clearfix" />
        </Card>
      </section>
      <Card>
        <div id="statusbar">
          <Version />
        </div>
      </Card>
      <div className="spacer_50" />
    </>
  );
}

export default HomePage;
