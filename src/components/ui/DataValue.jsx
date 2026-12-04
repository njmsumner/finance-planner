import classes from '../planner/Planner.module.css';

function DataValue({
  cls,
  title,
  id,
  val = '',
  value,
  'data-key': dataKey,
  'data-id': dataId,
  'data-type': dataType,
  'data-prefix': dataPrefix,
}) {
  const className = [classes.dataval, cls === 'wide' && classes.wide].filter(Boolean).join(' ');
  const valueProps = value === undefined ? { defaultValue: val ?? '' } : { value: value ?? '' };

  return (
    <div className={classes.form_item}>
      <label>
        {title}: &nbsp;
        <input
          type="text"
          className={className}
          id={id}
          data-title={title}
          readOnly
          data-key={dataKey}
          data-id={dataId}
          data-type={dataType}
          data-prefix={dataPrefix}
          {...valueProps}
        />
      </label>
    </div>
  );
}

export default DataValue;

