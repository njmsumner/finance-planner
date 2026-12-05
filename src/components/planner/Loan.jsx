import React from 'react';
import NumberInput from '../ui/NumberInput';
import SelectFromList from '../ui/SelectFromList';
import { Utils } from '../../utils/utils.js';
import classes from './Planner.module.css';

class Loan extends React.Component {
	loanData;
	loanId;

	constructor(props) {
		super(props);

		this.onChangeStored = this.onChangeStored.bind(this);

		this.loanId = 'loan' + this.props.num;

		var def_account = this.props.account_names.length > 0 ? this.props.account_names[0].id : '';
		this.defaultState = {
			loan_name: '',
			account_from: def_account,
			monthly_payment: '',
			num_months: '',
			loan_amount: '',
		};

		this.state = { ...this.defaultState };
	}

	// React Life Cycle

	componentDidMount() {
		// load from storage
		this.loanData = JSON.parse(localStorage.getItem(this.loanId));
		if (localStorage.getItem(this.loanId)) {
			this.loanData = Utils().cleanObjectNulls(this.loanData);
			this.setState({ ...this.loanData });
		} else {
			this.setState({ ...this.defaultState });
		}
	}

	componentDidUpdate(prevProps, prevState) {
		// save to storage
		if (prevState !== this.state) {
			var loanObj = { ...this.state };
			loanObj = Utils().cleanObjectNulls(loanObj);
			localStorage.setItem(this.loanId, JSON.stringify(loanObj));
		}
	}

	// Form Events

	// change of native input
	onChangeStored(e) {
		var id = '';
		var val = '';

		if (e.target.dataset.id === 'enabled') {
			id = 'enabled';
			val = e.target.checked;
		} else {
			id = e.target.dataset.id;
			val = e.target.value;
		}

		this.updateLoanAmounts(id, val);
	}

	// change of custom component input
	inputChangeHandler = (id, val) => {
		this.updateLoanAmounts(id, val);
	};

	// update Loan Amounts, set state and trigger stats update
	updateLoanAmounts = (id, val) => {
		var loanObj = { ...this.state };
		loanObj[id] = val;

		loanObj = Utils().cleanObjectNulls(loanObj);
		loanObj = this.updateLoanAmount(id, loanObj);

		this.setState({ ...loanObj });
		//this.props.useTimerForStats();
	};

	updateLoanAmount = (id, loanObj) => {
		if (id === 'loan_amount') {
			var monthly_payment = Utils().parseNumber(loanObj.monthly_payment);
			var num_months = Utils().parseNumber(loanObj.num_months);
			if (monthly_payment > 0) {
				num_months = Math.floor(0.999999 + Utils().parseNumber(loanObj.loan_amount) / monthly_payment);
			}
			loanObj.num_months = num_months;
		} else {
			var loan_amount = Utils().parseNumber(loanObj.num_months) * Utils().parseNumber(loanObj.monthly_payment);
			loanObj.loan_amount = Utils().formatNumber(loan_amount);
		}

		return loanObj;
	};

	render() {
		return (
			<div className="panelitem highlight" data-id={this.loanId} data-help="loan">
				<div className={classes.actions}>
					<button id="delete_button" type="button" data-id={this.props.num} aria-label={`Delete loan ${this.props.num}`} onClick={this.props.removeLoan}>
						{' '}
						X{' '}
					</button>
				</div>

				<input
					type="text"
					data-inline="true"
					data-id="loan_name"
					placeholder="Enter Name"
					aria-label={`Loan ${this.props.num} name`}
					className={classes.inline_edit}
					onChange={this.onChangeStored}
					value={this.state.loan_name}
				/>
				<div className="clearfix"></div>

				<SelectFromList
					data-id="account_from"
					title="Account From"
					names={this.props.account_names}
					inputChangeHandler={this.inputChangeHandler}
					val={this.state.account_from}
				/>
				<NumberInput
					data-id="monthly_payment"
					title="Monthly Payment"
					required="required"
					inputChangeHandler={this.inputChangeHandler}
					val={this.state.monthly_payment}
				/>

				<div className={classes.form_item}>
					<label>
						{' '}
						Number of Months: &nbsp;
						<input
							type="number"
							data-id="num_months"
							required="required"
							min="0"
							max="999"
							step="1"
							onChange={this.onChangeStored}
							value={this.state.num_months}
						/>
					</label>
				</div>

				<NumberInput
					data-key={this.loanId}
					data-id="loan_amount"
					title="Total Loan Amount"
					required="required"
					inputChangeHandler={this.inputChangeHandler}
					val={this.state.loan_amount}
				/>
			</div>
		);
	}
}

export default Loan;
