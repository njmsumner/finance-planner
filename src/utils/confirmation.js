export const CONFIRMATION_EVENT = 'planner:confirmation-request';

export function requestConfirmation({ title, message, confirmLabel = 'Delete' }) {
  return new Promise((resolve) => {
    const request = {
      title,
      message,
      confirmLabel,
      resolve,
      opener: document.activeElement,
      handled: false,
    };

    window.dispatchEvent(new CustomEvent(CONFIRMATION_EVENT, { detail: request }));
    if (!request.handled) resolve(false);
  });
}
