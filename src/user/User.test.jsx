import { renderHook } from '@testing-library/react';
import { useContext } from 'react';
import { describe, expect, it } from 'vitest';
import UserContext from './User';

describe('UserContext', () => {
  it('provides an explicit null value when no provider is present', () => {
    const { result } = renderHook(() => useContext(UserContext));

    expect(result.current).toBeNull();
  });
});
