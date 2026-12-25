import React from 'react';
import classes from '../planner/Planner.module.css';

class SelectFromList extends React.Component {
  constructor(props) {
    super(props);

    this.myChangeHandler = this.myChangeHandler.bind(this);
  }

  myChangeHandler = (val) => {
    if (this.props.inputChangeHandler) {
      this.props.inputChangeHandler(this.props['data-id'], val);
    }
  };

  render() {
    const isRequired = this.props.optBlank ? '' : 'required';
    const names = Array.isArray(this.props.names)
      ? this.props.names.filter((item) => item && typeof item === 'object')
      : [];
    return (
      <div className={classes.form_item} ref={this.innerRef} data-help={this.props['data-help']}>
        <label>
          {' '}
          {this.props.title}: &nbsp;
          <select
            aria-label={this.props.ariaLabel}
            data-title={this.props.title}
            data-key={this.props['data-key']}
            data-id={this.props['data-id']}
            onChange={(event) => {
              this.myChangeHandler(event.target.value, this);
            }}
            value={this.props.val}
            required={isRequired}
          >
            {this.props.optBlank && (
              <option key="" value="">
                {' '}
              </option>
            )}

            {names.map((item) => (
              <option key={item.id} value={item.id}>
                {' '}
                {item.name}{' '}
              </option>
            ))}
          </select>
        </label>
      </div>
    );
  }
}

export default SelectFromList;
