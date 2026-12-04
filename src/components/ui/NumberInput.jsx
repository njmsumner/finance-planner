import { forwardRef, useRef } from 'react';
import classes from '../planner/Planner.module.css';

function formatCurrencyInput(value, blur = false) {
  if (value === '') return '';

  const source = String(value);
  const negative = source.trimStart().startsWith('-');
  const sanitized = source.replace(/,/g, '').replace(/[^\d.]/g, '');
  const decimalIndex = sanitized.indexOf('.');
  const hasDecimal = decimalIndex >= 0;
  const wholeDigits = (hasDecimal ? sanitized.slice(0, decimalIndex) : sanitized) || '0';
  let decimalDigits = hasDecimal ? sanitized.slice(decimalIndex + 1).replace(/\./g, '').slice(0, 2) : '';

  if (blur && hasDecimal && decimalDigits.length === 1) decimalDigits += '0';

  const groupedWhole = wholeDigits.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  return `${negative ? '-' : ''}${groupedWhole}${hasDecimal ? `.${decimalDigits}` : ''}`;
}

const NumberInput = forwardRef(function NumberInput({
  'data-id': dataId,
  'data-help': dataHelp,
  title,
  val = '',
  required = false,
  inputChangeHandler,
  id,
  innerRef,
}, forwardedRef) {
  const inputRef = useRef(null);

  function setInputRef(element) {
    inputRef.current = element;
    for (const ref of [forwardedRef, innerRef]) {
      if (typeof ref === 'function') ref(element);
      else if (ref) ref.current = element;
    }
  }

  function handleValueChange(event, isBlur = false) {
    const input = event.currentTarget;
    const caret = input.selectionStart ?? input.value.length;
    const digitsBeforeCaret = (input.value.slice(0, caret).match(/\d/g) || []).length;
    const formatted = formatCurrencyInput(input.value, isBlur);

    input.value = formatted;
    const digitPositions = [...formatted].reduce((positions, character, index) => {
      if (/\d/.test(character)) positions.push(index + 1);
      return positions;
    }, []);
    const nextCaret = digitPositions[Math.min(digitsBeforeCaret, digitPositions.length - 1)] ?? formatted.length;
    input.setSelectionRange(nextCaret, nextCaret);
    inputChangeHandler?.(dataId, formatted);
  }

  return (
    <div className={classes.form_item} data-help={dataHelp}>
      <label>
        <span>{title}</span>: &nbsp;
        <input
          id={id}
          ref={setInputRef}
          type="text"
          data-id={dataId}
          data-type="currency"
          data-title={title}
          value={val ?? ''}
          placeholder=""
          required={required}
          onChange={(event) => handleValueChange(event)}
          onBlur={(event) => handleValueChange(event, true)}
        />
      </label>
    </div>
  );
});

export default NumberInput;

