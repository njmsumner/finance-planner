import axeMatchers from '@chialab/vitest-axe';
import '@testing-library/jest-dom/vitest';
import { cleanup } from '@testing-library/react';
import { run as axe } from 'axe-core';
import { afterEach, expect } from 'vitest';

expect.extend(axeMatchers);

afterEach(async () => {
  try {
    expect(await axe(document.body)).toHaveNoViolations();
  } finally {
    cleanup();
  }
});
