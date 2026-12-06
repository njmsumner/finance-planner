import React from 'react';
import NumberInput from '../ui/NumberInput';
import DataValue from '../ui/DataValue';
import classes from './Planner.module.css';

class Property extends React.Component {
    propertyData;
    propertyId;

    constructor(props) {
        super(props);

        this.onChangeStored = this.onChangeStored.bind(this);

        this.propertyId = 'property' + this.props.num;

        this.defaultState = {
            enabled: true,
            property_name: '',
            property_value: '',
            loan_amount: '',
            monthly_payment: '',
            interest_rate: '',
            appreciation_rate: '',
            monthly_overpayment: 0,
            cost: 0,
        };

        this.state = { ...this.defaultState };
    }

    componentDidMount() {
        this.propertyData = JSON.parse(localStorage.getItem(this.propertyId));

        if (localStorage.getItem(this.propertyId)) {
            this.setState({ ...this.propertyData });
        } else {
            this.setState({ ...this.defaultState });
        }
    }

    componentDidUpdate(prevProps, prevState) {
        if (prevState !== this.state) {
            localStorage.setItem(this.propertyId, JSON.stringify(this.state));
        }
    }

    onChangeStored(e) {
        if (e.target.dataset.id === 'enabled') {
            this.setState({ enabled: e.target.checked });
        } else {
            this.setState({ [e.target.dataset.id]: e.target.value });
        }
    }

    inputChangeHandler = (id, val) => {
        this.setState({ [id]: val });
    };

    render() {
        return (
            <div className="panelitem highlight" data-id={this.propertyId} data-help="property">
                <div className={classes.actions}>
                    <button id="delete_button" type="button" data-id={this.props.num} aria-label={`Delete property ${this.props.num}`} onClick={this.props.removeProperty}>
                        {' '}
                        X{' '}
                    </button>
                </div>

                <input
                    type="text"
                    data-inline="true"
                    data-id="property_name"
                    placeholder="Enter Name"
                    aria-label={`Property ${this.props.num} name`}
                    className={classes.inline_edit}
                    onChange={this.onChangeStored}
                    value={this.state.property_name}
                />

                <div className="clearfix"></div>

                <NumberInput
                    data-id="property_value"
                    title="Property Value"
                    required="required"
                    inputChangeHandler={this.inputChangeHandler}
                    val={this.state.property_value}
                />

                <NumberInput
                    data-id="loan_amount"
                    title="Loan Amount"
                    required="required"
                    inputChangeHandler={this.inputChangeHandler}
                    val={this.state.loan_amount}
                />

                <NumberInput
                    data-id="monthly_payment"
                    title="Monthly Payment"
                    required="required"
                    inputChangeHandler={this.inputChangeHandler}
                    val={this.state.monthly_payment}
                />

                <ul>
                    <li>
                        <label>
                            {' '}
                            Interest Rate: &nbsp;
                            <input
                                type="number"
                                data-id="interest_rate"
                                required="required"
                                min="0"
                                max="100"
                                step="0.01"
                                data-type="percent"
                                onChange={this.onChangeStored}
                                value={this.state.interest_rate}
                            />
                        </label>
                    </li>
                    <li>
                        <label>
                            {' '}
                            Appreciation Rate: &nbsp;
                            <input
                                type="number"
                                data-id="appreciation_rate"
                                required="required"
                                min="-100"
                                max="100"
                                step="0.1"
                                data-type="percent"
                                onChange={this.onChangeStored}
                                value={this.state.appreciation_rate}
                            />
                        </label>
                    </li>
                    <li>
                        <label>
                            {' '}
                            Already Purchased: &nbsp;
                            <input type="checkbox" data-id="enabled" onChange={this.onChangeStored} checked={this.state.enabled} />
                        </label>
                    </li>
                </ul>

                <DataValue data-type="info" data-prefix="currency" title="Interest/Month" data-key={this.propertyId} data-id="interest_month" />
                <DataValue data-type="info" data-prefix="currency" title="Repayment/Month" data-key={this.propertyId} data-id="repayment_month" />
                <DataValue data-type="info" title="LTV" data-key={this.propertyId} data-id="ltv" />
            </div>
        );
    }
}

export default Property;
