import { forwardRef } from 'react';
import classes from '../planner/Planner.module.css';

const EMPTY_VALUE = '';
const ZERO_VALUE = '0';
const DECIMAL_SEPARATOR = '.';
const GROUP_SEPARATOR = ',';
const CURRENCY_DECIMAL_PLACES = 2;
const DIGIT_PATTERN = /\d/g;
const DIGIT_CHARACTER_PATTERN = /\d/;
const COMMA_PATTERN = /,/g;
const INVALID_CURRENCY_CHARACTER_PATTERN = /[^\d.]/g;
const EXTRA_DECIMAL_PATTERN = /\./g;
const WHOLE_NUMBER_GROUP_PATTERN = /\B(?=(\d{3})+(?!\d))/g;

function formatCurrencyInput(value, blur = false) {
  if (value == null || value === EMPTY_VALUE) return EMPTY_VALUE;

  const source = String(value);
  const negative = source.trimStart().startsWith('-');
  const sanitized = source.replace(COMMA_PATTERN, EMPTY_VALUE).replace(INVALID_CURRENCY_CHARACTER_PATTERN, EMPTY_VALUE);
  const decimalIndex = sanitized.indexOf(DECIMAL_SEPARATOR);
  const hasDecimal = decimalIndex >= 0;
  const wholeDigits = (hasDecimal ? sanitized.slice(0, decimalIndex) : sanitized) || ZERO_VALUE;
  let decimalDigits = hasDecimal
    ? sanitized
        .slice(decimalIndex + 1)
        .replace(EXTRA_DECIMAL_PATTERN, EMPTY_VALUE)
        .slice(0, CURRENCY_DECIMAL_PLACES)
    : EMPTY_VALUE;

  if (blur && hasDecimal && decimalDigits.length === 1) decimalDigits += '0';

  const groupedWhole = wholeDigits.replace(WHOLE_NUMBER_GROUP_PATTERN, GROUP_SEPARATOR);
  return `${negative ? '-' : EMPTY_VALUE}${groupedWhole}${hasDecimal ? `${DECIMAL_SEPARATOR}${decimalDigits}` : EMPTY_VALUE}`;
}

function getCaretPosition(value, digitsBeforeCaret) {
  if (digitsBeforeCaret === 0) return 0;

  let digitsSeen = 0;
  for (let index = 0; index < value.length; index += 1) {
    if (DIGIT_CHARACTER_PATTERN.test(value[index])) {
      digitsSeen += 1;
      if (digitsSeen === digitsBeforeCaret) return index + 1;
    }
  }

  return value.length;
}

const NumberInput = forwardRef(function NumberInput(
  {
    'data-id': dataId,
    'data-help': dataHelp,
    ariaLabel,
    title,
    val = '',
    required = false,
    inputChangeHandler,
    id,
    innerRef,
  },
  forwardedRef,
) {
  function setInputRef(element) {
    for (const ref of [forwardedRef, innerRef]) {
      if (typeof ref === 'function') ref(element);
      else if (ref && typeof ref === 'object' && 'current' in ref) ref.current = element;
    }
  }

  function handleValueChange(event, isBlur = false) {
    const input = event.currentTarget;
    const caret = input.selectionStart ?? input.value.length;
    const digitsBeforeCaret = (input.value.slice(0, caret).match(DIGIT_PATTERN) || []).length;
    const formatted = formatCurrencyInput(input.value, isBlur);

    input.value = formatted;
    const nextCaret = getCaretPosition(formatted, digitsBeforeCaret);
    input.setSelectionRange(nextCaret, nextCaret);
    if (typeof inputChangeHandler === 'function') inputChangeHandler(dataId, formatted);
  }

  return (
    <div className={classes.form_item} data-help={dataHelp}>
      <label>
        <span>{title}</span>: &nbsp;
        <input
          id={id}
          aria-label={ariaLabel}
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
