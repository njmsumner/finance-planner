import React from 'react';
import DataValue from '../ui/DataValue';
import NumberInput from '../ui/NumberInput';
import classes from './Planner.module.css';

const PROPERTY_ID_PREFIX = 'property';
const INVALID_PROPERTY_WARNING = 'Could not load saved property: ';
const PROPERTY_SAVE_WARNING = 'Could not save property: ';
const DEFAULT_PROPERTY_DATA = Object.freeze({
    enabled: true,
    property_name: '',
    property_value: '',
    loan_amount: '',
    monthly_payment: '',
    interest_rate: '',
    appreciation_rate: '',
    monthly_overpayment: 0,
    cost: 0,
});
const EDITABLE_PROPERTY_FIELDS = new Set([
    'enabled',
    'property_name',
    'property_value',
    'loan_amount',
    'monthly_payment',
    'interest_rate',
    'appreciation_rate',
]);
const CURRENCY_PROPERTY_FIELDS = new Set(['property_value', 'loan_amount', 'monthly_payment']);

function isRecord(value) {
    return value !== null && typeof value === 'object' && !Array.isArray(value);
}

function normalizeInputValue(value, fallback) {
    if (typeof value === 'string') return value;
    if (typeof value === 'number' && Number.isFinite(value)) return String(value);
    return fallback;
}

function normalizeCalculatedValue(value, fallback) {
    if (typeof value === 'number' && Number.isFinite(value)) return value;
    if (typeof value === 'string' && value.trim() !== '' && Number.isFinite(Number(value))) return Number(value);
    return fallback;
}

function normalizePropertyData(value) {
    if (!isRecord(value)) return { ...DEFAULT_PROPERTY_DATA };

    return {
        enabled: typeof value.enabled === 'boolean' ? value.enabled : DEFAULT_PROPERTY_DATA.enabled,
        property_name: typeof value.property_name === 'string' ? value.property_name : DEFAULT_PROPERTY_DATA.property_name,
        property_value: normalizeInputValue(value.property_value, DEFAULT_PROPERTY_DATA.property_value),
        loan_amount: normalizeInputValue(value.loan_amount, DEFAULT_PROPERTY_DATA.loan_amount),
        monthly_payment: normalizeInputValue(value.monthly_payment, DEFAULT_PROPERTY_DATA.monthly_payment),
        interest_rate: normalizeInputValue(value.interest_rate, DEFAULT_PROPERTY_DATA.interest_rate),
        appreciation_rate: normalizeInputValue(value.appreciation_rate, DEFAULT_PROPERTY_DATA.appreciation_rate),
        monthly_overpayment: normalizeCalculatedValue(value.monthly_overpayment, DEFAULT_PROPERTY_DATA.monthly_overpayment),
        cost: normalizeCalculatedValue(value.cost, DEFAULT_PROPERTY_DATA.cost),
    };
}

function loadPropertyData(propertyId) {
    let rawData;
    try {
        rawData = localStorage.getItem(propertyId);
    } catch (error) {
        console.warn(INVALID_PROPERTY_WARNING + propertyId, error);
        return { ...DEFAULT_PROPERTY_DATA };
    }

    if (rawData === null) return { ...DEFAULT_PROPERTY_DATA };

    let savedData;
    try {
        savedData = JSON.parse(rawData);
    } catch (error) {
        console.warn(INVALID_PROPERTY_WARNING + propertyId, error);
        return { ...DEFAULT_PROPERTY_DATA };
    }

    if (!isRecord(savedData)) console.warn(INVALID_PROPERTY_WARNING + propertyId);
    return normalizePropertyData(savedData);
}

class Property extends React.Component {
    propertyId;

    constructor(props) {
        super(props);

        this.onChangeStored = this.onChangeStored.bind(this);

        this.propertyId = PROPERTY_ID_PREFIX + this.props.num;
        this.state = { ...DEFAULT_PROPERTY_DATA };
    }

    componentDidMount() {
        this.setState(loadPropertyData(this.propertyId));
    }

    componentDidUpdate(_prevProps, prevState) {
        if (prevState === this.state) return;

        try {
            localStorage.setItem(this.propertyId, JSON.stringify(this.state));
        } catch (error) {
            console.warn(PROPERTY_SAVE_WARNING + this.propertyId, error);
        }
    }

    onChangeStored(e) {
        const field = e?.target?.dataset?.id;
        if (!EDITABLE_PROPERTY_FIELDS.has(field)) return;

        if (field === 'enabled') {
            if (typeof e.target.checked !== 'boolean') return;
            this.setState({ enabled: e.target.checked });
            return;
        }

        if (typeof e.target.value !== 'string') return;
        this.setState({ [field]: e.target.value });
    }

    inputChangeHandler = (id, val) => {
        if (!CURRENCY_PROPERTY_FIELDS.has(id) || typeof val !== 'string') return;
        this.setState({ [id]: val });
    };

    render() {
        return (
            <div className="panelitem highlight" data-id={this.propertyId} data-help="property">
                <div className={classes.actions}>
                    <button type="button" data-id={this.props.num} aria-label={`Delete property ${this.props.num}`} onClick={this.props.removeProperty}>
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
                    ariaLabel={`Property ${this.props.num} property value`}
                    required="required"
                    inputChangeHandler={this.inputChangeHandler}
                    val={this.state.property_value}
                />

                <NumberInput
                    data-id="loan_amount"
                    title="Loan Amount"
                    ariaLabel={`Property ${this.props.num} loan amount`}
                    required="required"
                    inputChangeHandler={this.inputChangeHandler}
                    val={this.state.loan_amount}
                />

                <NumberInput
                    data-id="monthly_payment"
                    title="Monthly Payment"
                    ariaLabel={`Property ${this.props.num} monthly payment`}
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
                                aria-label={`Property ${this.props.num} interest rate`}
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
                                aria-label={`Property ${this.props.num} appreciation rate`}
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
                            <input type="checkbox" data-id="enabled" aria-label={`Property ${this.props.num} already purchased`} onChange={this.onChangeStored} checked={this.state.enabled} />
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
