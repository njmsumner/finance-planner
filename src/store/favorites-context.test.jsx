import { act, renderHook } from '@testing-library/react';
import { useContext } from 'react';
import { describe, expect, it } from 'vitest';
import FavoritesContext, {
  FavoritesContextProvider
} from './favorites-context';

const wrapper = ({ children }) => (
  <FavoritesContextProvider>{children}</FavoritesContextProvider>
);

function useFavorites() {
  return useContext(FavoritesContext);
}

describe('FavoritesContextProvider', () => {
  it('adds and removes favorites while exposing the current count', () => {
    const { result } = renderHook(useFavorites, { wrapper });
    const favorite = { id: 'meetup-1', title: 'Planning session' };

    act(() => result.current.addFavorite(favorite));

    expect(result.current.favorites).toEqual([favorite]);
    expect(result.current.totalFavorites).toBe(1);
    expect(result.current.itemIsFavorite('meetup-1')).toBe(true);

    act(() => result.current.removeFavorite('meetup-1'));

    expect(result.current.favorites).toEqual([]);
    expect(result.current.totalFavorites).toBe(0);
    expect(result.current.itemIsFavorite('meetup-1')).toBe(false);
  });

  it('rejects invalid favorites and meetup ids before updating state', () => {
    const { result } = renderHook(useFavorites, { wrapper });

    expect(() => result.current.addFavorite(null)).toThrow(TypeError);
    expect(() => result.current.addFavorite({})).toThrow(TypeError);
    expect(() => result.current.addFavorite({ id: '  ' })).toThrow(TypeError);
    expect(() => result.current.removeFavorite('')).toThrow(TypeError);
    expect(() => result.current.itemIsFavorite(Number.NaN)).toThrow(TypeError);

    expect(result.current.favorites).toEqual([]);
  });
});
