import { describe, expect, it } from 'vitest';
import { Help } from './help-text.js';

describe('Help', () => {
  it('returns complete help text without exposing shared mutable data', () => {
    const firstHelp = Help();
    const secondHelp = Help();

    firstHelp.text['plan.scenario_name'] = 'Changed help text';

    expect(Object.values(secondHelp.text).every((value) => typeof value === 'string' && value.length > 0)).toBe(true);
    expect(secondHelp.text['plan.scenario_name']).toBe('Enter a name for this plan');
    expect(secondHelp.text).not.toBe(firstHelp.text);
  });

  it('preserves literal markup and corrected loan wording', () => {
    const { text } = Help();

    expect(text['event.event_type']).toBe('Select an event type<br/>Cash Payment');
    expect(text['loan.account_from']).toBe('The account from which payments on this loan/payment plan are made');
  });
});
