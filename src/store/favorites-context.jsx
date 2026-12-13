import { createContext, useState } from 'react';

const INVALID_FAVORITE_MESSAGE =
  'A favorite must be an object with a non-empty string or finite numeric id.';
const INVALID_MEETUP_ID_MESSAGE =
  'A meetup id must be a non-empty string or finite number.';

const FavoritesContext = createContext({
  favorites: [],
  totalFavorites: 0,
  addFavorite: () => {},
  removeFavorite: () => {},
  itemIsFavorite: () => {}
});

function isValidMeetupId(meetupId) {
  return (
    (typeof meetupId === 'string' && meetupId.trim().length > 0) ||
    (typeof meetupId === 'number' && Number.isFinite(meetupId))
  );
}

function validateMeetupId(meetupId) {
  if (!isValidMeetupId(meetupId)) {
    throw new TypeError(INVALID_MEETUP_ID_MESSAGE);
  }
}

function validateFavorite(favoriteMeetup) {
  if (
    favoriteMeetup === null ||
    typeof favoriteMeetup !== 'object' ||
    Array.isArray(favoriteMeetup) ||
    !isValidMeetupId(favoriteMeetup.id)
  ) {
    throw new TypeError(INVALID_FAVORITE_MESSAGE);
  }
}

export function FavoritesContextProvider({ children }) {
  const [userFavorites, setUserFavorites] = useState([]);

  function addFavoriteHandler(favoriteMeetup) {
    validateFavorite(favoriteMeetup);
    setUserFavorites((prevUserFavorites) => {
      return prevUserFavorites.concat(favoriteMeetup);
    });
  }

  function removeFavoriteHandler(meetupId) {
    validateMeetupId(meetupId);
    setUserFavorites((previousFavorites) =>
      previousFavorites.filter((favorite) => favorite.id !== meetupId)
    );
  }

  function itemIsFavoriteHandler(meetupId) {
    validateMeetupId(meetupId);
    return userFavorites.some((favorite) => favorite.id === meetupId);
  }

  const context = {
    favorites: userFavorites,
    totalFavorites: userFavorites.length,
    addFavorite: addFavoriteHandler,
    removeFavorite: removeFavoriteHandler,
    itemIsFavorite: itemIsFavoriteHandler
  };

  return (
    <FavoritesContext.Provider value={context}>
      {children}
    </FavoritesContext.Provider>
  );
}

export default FavoritesContext;
