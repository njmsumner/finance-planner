import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const plannerStyles = readFileSync('src/components/planner/Planner.module.css', 'utf8');

describe('Planner responsive layout', () => {
  it('stacks planner panels and fields on narrow screens without fixed input offsets', () => {
    expect(plannerStyles).toMatch(/@media\s*\(max-width:\s*600px\)/);
    expect(plannerStyles).toMatch(/\.form\s+:global\(div\.panel\)\s*\{[^}]*float:\s*none/s);
    expect(plannerStyles).toMatch(/\.form\s+:global\(div\.panel\)\s*\{[^}]*width:\s*100%/s);
    expect(plannerStyles).toMatch(/\.form\s+label\s*\{[^}]*width:\s*100%/s);
    expect(plannerStyles).not.toMatch(/margin-right:\s*(?:85|60|136)px/);
  });
});
