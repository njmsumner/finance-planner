import { useEffect, useRef } from 'react';
import classes from './Popup.module.css';

const POPUP_ID = 'popup';
const POPUP_BAR_ID = 'popup_bar';
const POPUP_TITLE_ID = 'popup_title';
const POPUP_CONTENT_ID = 'popup_content';
const CLOSE_BUTTON_ID = 'btn_close';
const ESCAPE_KEY = 'Escape';
const DISPLAY_NONE = 'none';
const POSITION_ABSOLUTE = 'absolute';

function Popup({ title }) {
  const popupRef = useRef(null);
  const barRef = useRef(null);
  const titleRef = useRef(null);
  const contentRef = useRef(null);
  const closeButtonRef = useRef(null);
  const offsetRef = useRef({ x: 0, y: 0 });

  useEffect(() => {
    const popup = popupRef.current;
    const bar = barRef.current;
    const popupTitle = titleRef.current;
    const content = contentRef.current;
    const closeButton = closeButtonRef.current;
    if (!popup || !bar || !popupTitle || !content || !closeButton) return undefined;

    function closePopup() {
      popup.style.display = DISPLAY_NONE;
      popupTitle.textContent = '';
      content.textContent = '';
    }

    function startDrag(event) {
      if (!Number.isFinite(event.clientX) || !Number.isFinite(event.clientY)) return;

      offsetRef.current = {
        x: event.clientX - popup.offsetLeft,
        y: event.clientY - popup.offsetTop,
      };
    }

    function movePopup(event) {
      if (event.buttons !== 1 || !Number.isFinite(event.clientX) || !Number.isFinite(event.clientY)) return;

      popup.style.position = POSITION_ABSOLUTE;
      popup.style.left = `${event.clientX - offsetRef.current.x}px`;
      popup.style.top = `${event.clientY - offsetRef.current.y}px`;
    }

    function closeOnEscape(event) {
      if (event.key === ESCAPE_KEY && popup.style.display !== DISPLAY_NONE) closePopup();
    }

    bar.addEventListener('mousedown', startDrag);
    window.addEventListener('mousemove', movePopup);
    closeButton.addEventListener('click', closePopup);
    window.addEventListener('keydown', closeOnEscape);

    return () => {
      bar.removeEventListener('mousedown', startDrag);
      window.removeEventListener('mousemove', movePopup);
      closeButton.removeEventListener('click', closePopup);
      window.removeEventListener('keydown', closeOnEscape);
    };
  }, []);

  return (
    <div ref={popupRef} className={classes.popup} id={POPUP_ID} role='dialog' aria-labelledby={POPUP_TITLE_ID}>
      <div ref={barRef} id={POPUP_BAR_ID} className={classes.popup_bar}>
        <span ref={titleRef} id={POPUP_TITLE_ID}>
          {title}
        </span>
        <button ref={closeButtonRef} id={CLOSE_BUTTON_ID} className={classes.btn_close} type='button'>
          Close
        </button>
      </div>
      <div ref={contentRef} className={classes.popup_content} id={POPUP_CONTENT_ID} />
    </div>
  );
}

export default Popup;
