import { expect, it } from 'vitest';
import { PlannerUtils } from '../planner-utils';

it('builds a remortgage description with the property name and amount', () => {
  const event = {
    event_type: 'remortgage',
    event_property: '1',
    event_amount: 1234,
  };
  const accounts = [];
  const properties = [{ type: 'property', num: '1', property_name: 'Home' }];

  const result = PlannerUtils().getEventWithDesc({ ...event }, accounts, properties, 'num');

  expect(result.event_type_name).toBe('Remortgage');
  expect(result.event_desc).toBe('Home £1,234');
});
