import React from 'react';

class SelectFromList extends React.Component {
	constructor(props) {
		super(props);

		this.myChangeHandler = this.myChangeHandler.bind(this);
	}

	myChangeHandler = (val, obj) => {
		if (this.props.inputChangeHandler) {
			this.props.inputChangeHandler(this.props['data-id'], val);
		}
	};

	render() {
		const isRequired = this.props.optBlank ? '' : 'required';
		return (
			<li ref={this.innerRef} data-help={this.props['data-help']}>
				<label>
					{' '}
					{this.props.title}: &nbsp;
					<select
						data-title={this.props.title}
						data-key={this.props.key}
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

						{this.props.names.map((item) => (
							<option key={item.id} value={item.id}>
								{' '}
								{item.name}{' '}
							</option>
						))}
					</select>
				</label>
			</li>
		);
	}
}

export default SelectFromList;
