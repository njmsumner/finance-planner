import classes from '../planner/Planner.module.css';

const EMPTY_VALUE = '';
const INPUT_TYPE = 'text';
const WIDE_CLASS = 'wide';

function normalizeInputValue(value) {
  if (value === null || value === undefined) {
    return EMPTY_VALUE;
  }

  if (typeof value === 'string' || typeof value === 'boolean' || typeof value === 'bigint') {
    return String(value);
  }

  return typeof value === 'number' && Number.isFinite(value) ? String(value) : EMPTY_VALUE;
}

function normalizeAttributeValue(value) {
  if (typeof value === 'string' || typeof value === 'bigint') {
    return String(value);
  }

  return typeof value === 'number' && Number.isFinite(value) ? String(value) : undefined;
}

function DataValue({
  cls,
  title,
  id,
  val = EMPTY_VALUE,
  value,
  'data-key': dataKey,
  'data-id': dataId,
  'data-type': dataType,
  'data-prefix': dataPrefix,
}) {
  const className = [classes.dataval, cls === WIDE_CLASS && classes.wide].filter(Boolean).join(' ');
  const displayTitle = normalizeAttributeValue(title);
  const inputValue = normalizeInputValue(value === undefined ? val : value);
  const valueProps = value === undefined ? { defaultValue: inputValue } : { value: inputValue };

  return (
    <div className={classes.form_item}>
      <label>
        {displayTitle}: &nbsp;
        <input
          type={INPUT_TYPE}
          className={className}
          id={normalizeAttributeValue(id)}
          data-title={displayTitle}
          readOnly
          data-key={normalizeAttributeValue(dataKey)}
          data-id={normalizeAttributeValue(dataId)}
          data-type={normalizeAttributeValue(dataType)}
          data-prefix={normalizeAttributeValue(dataPrefix)}
          {...valueProps}
        />
      </label>
    </div>
  );
}

export default DataValue;

