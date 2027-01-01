import { useEffect, useRef } from 'react';
import classes from './Popup.module.css';

const ESCAPE_KEY = 'Escape';
const OPEN_EVENT = 'planner:help-popup-open';

function Popup({ title }) {
  const popupRef = useRef(null);
  const titleRef = useRef(null);
  const contentRef = useRef(null);
  const closeButtonRef = useRef(null);
  const openerRef = useRef(null);
  const dragStateRef = useRef({ isDragging: false, startX: 0, startY: 0 });

  useEffect(() => {
    const popup = popupRef.current;
    const titleElement = titleRef.current;
    const contentElement = contentRef.current;
    const closeButton = closeButtonRef.current;
    if (!popup || !titleElement || !contentElement || !closeButton) return undefined;

    function finishClose() {
      titleElement.textContent = '';
      contentElement.textContent = '';
      const opener = openerRef.current;
      openerRef.current = null;
      if (opener instanceof HTMLElement && opener.isConnected) opener.focus();
    }

    function closePopup() {
      if (popup.open && typeof popup.close === 'function') popup.close();
      else popup.removeAttribute('open');
      finishClose();
    }

    function openPopup(event) {
      const { opener, title: popupTitle, content } = event.detail ?? {};
      if (!popup.open) openerRef.current = opener instanceof HTMLElement ? opener : document.activeElement;
      titleElement.textContent = popupTitle || title;
      contentElement.innerHTML = typeof content === 'string' ? content : '';
      if (!popup.open) {
        if (typeof popup.showModal === 'function') popup.showModal();
        else popup.setAttribute('open', '');
      }
      closeButton.focus();
    }

    function cancelPopup(event) {
      event.preventDefault();
      closePopup();
    }

    function onClose() {
      finishClose();
    }

    function startDragging(event) {
      if (!Number.isFinite(event.clientX) || !Number.isFinite(event.clientY)) return;
      dragStateRef.current = {
        isDragging: true,
        startX: event.clientX - popup.offsetLeft,
        startY: event.clientY - popup.offsetTop,
      };
    }

    function movePopup(event) {
      const { isDragging, startX, startY } = dragStateRef.current;
      if (!isDragging || event.buttons !== 1) return;
      if (!Number.isFinite(event.clientX) || !Number.isFinite(event.clientY)) return;
      popup.style.position = 'absolute';
      popup.style.left = `${event.clientX - startX}px`;
      popup.style.top = `${event.clientY - startY}px`;
    }

    function stopDragging() {
      dragStateRef.current.isDragging = false;
    }

    window.addEventListener(OPEN_EVENT, openPopup);
    window.addEventListener('mousemove', movePopup);
    window.addEventListener('mouseup', stopDragging);
    popup.addEventListener('cancel', cancelPopup);
    popup.addEventListener('close', onClose);
    closeButton.addEventListener('click', closePopup);
    popup.querySelector('#popup_bar')?.addEventListener('mousedown', startDragging);

    return () => {
      window.removeEventListener(OPEN_EVENT, openPopup);
      window.removeEventListener('mousemove', movePopup);
      window.removeEventListener('mouseup', stopDragging);
      popup.removeEventListener('cancel', cancelPopup);
      popup.removeEventListener('close', onClose);
      closeButton.removeEventListener('click', closePopup);
      popup.querySelector('#popup_bar')?.removeEventListener('mousedown', startDragging);
    };
  }, [title]);

  return (
    <dialog
      ref={popupRef}
      className={classes.popup}
      id="popup"
      role="dialog"
      aria-modal="true"
      aria-labelledby="popup_title"
      onKeyDown={(event) => {
        if (event.key === ESCAPE_KEY) {
          event.preventDefault();
          event.currentTarget.dispatchEvent(new Event('cancel', { cancelable: true }));
        }
      }}
    >
      <div className={classes.popup_bar} id="popup_bar">
        <span id="popup_title" ref={titleRef}>
          {title}
        </span>
        <button className={classes.btn_close} id="btn_close" ref={closeButtonRef} type="button" aria-label="Close help">
          Close
        </button>
      </div>
      <div className={classes.popup_content} id="popup_content" ref={contentRef} />
    </dialog>
  );
}

export default Popup;
