import React from 'react';
import NumberInput from '../ui/NumberInput';
import classes from './Planner.module.css';

class Account extends React.Component {
  accountData;
  accountId;

  constructor(props) {
    super(props);

    this.onChangeStored = this.onChangeStored.bind(this);
    this.accountId = 'account' + this.props.num;

    this.defaultState = {
      account_name: '',
      balance: '0',
      save_rate: '0',
      interest_rate: '0'
    };

    this.state = { ...this.defaultState };
  }

  // React Life Cycle
  componentDidMount() {
      this.accountData = JSON.parse(localStorage.getItem(this.accountId));
      if (localStorage.getItem(this.accountId)) {
          this.setState({...this.accountData});
      } else {
          this.setState({...this.defaultState});
      }
  }

  componentDidUpdate(prevProps, prevState) {
    if (prevState !== this.state) {
      localStorage.setItem(this.accountId, JSON.stringify(this.state));
    }
  }

  // Form Events

  onChangeStored(e) {
      this.setState({ [e.target.dataset.id]: e.target.value });
  }

  // amount field
  inputChangeHandler = (id, val) => {
     this.setState({ [id] : val });
  }

  render() {

    return (
      <div className="panelitem highlight" data-id={this.accountId} data-help="account">
        <div className={classes.actions}>
          <button id="delete_button" type="button" data-id={this.props.num} aria-label={`Delete account ${this.props.num}`} onClick={this.props.removeAccount}> X </button>
        </div>

        <input type="text" data-inline="true" data-id="account_name" placeholder="Enter Name" aria-label={`Account ${this.props.num} name`} className={classes.inline_edit} onChange={this.onChangeStored} value={this.state.account_name} />
        <div className="clearfix"></div>

        <NumberInput data-id="balance" title="Balance" required="required" inputChangeHandler={this.inputChangeHandler} val={this.state.balance} />
        <NumberInput data-id="save_rate" title="Save Rate" required="required" inputChangeHandler={this.inputChangeHandler} val={this.state.save_rate} />

        <div className={classes.form_item}>
          <label> Interest Rate: &nbsp;
            <input type="number" data-id="interest_rate" required="required" min="0"  max="100" step="0.1" data-type="percent" onChange={this.onChangeStored}
            value={this.state.interest_rate} />
          </label>
        </div>
      </div>
    );
  }

}

export default Account;
