import '@testing-library/jest-dom/vitest';
import { afterEach, expect } from 'vitest';
import { cleanup } from '@testing-library/react';
import { run as axe } from 'axe-core';
import axeMatchers from '@chialab/vitest-axe';

expect.extend(axeMatchers);

afterEach(async () => {
  try {
    expect(await axe(document.body)).toHaveNoViolations();
  } finally {
    cleanup();
  }
});
