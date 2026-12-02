import { useEffect, useRef } from 'react';
import classes from './Popup.module.css';

function Popup({ title }) {
  const popupRef = useRef(null);
  const offsetRef = useRef({ x: 0, y: 0 });

  useEffect(() => {
    const popup = popupRef.current;
    const bar = document.getElementById('popup_bar');
    const closeButton = document.getElementById('btn_close');
    if (!popup || !bar || !closeButton) return undefined;

    function closePopup() {
      popup.style.display = 'none';
      document.getElementById('popup_title').textContent = '';
      document.getElementById('popup_content').textContent = '';
    }

    function startDrag(event) {
      offsetRef.current = {
        x: event.clientX - popup.offsetLeft,
        y: event.clientY - popup.offsetTop,
      };
    }

    function movePopup(event) {
      if (event.buttons !== 1) return;
      popup.style.position = 'absolute';
      popup.style.left = `${event.clientX - offsetRef.current.x}px`;
      popup.style.top = `${event.clientY - offsetRef.current.y}px`;
    }

    function closeOnEscape(event) {
      if (event.key === 'Escape' && popup.style.display !== 'none') closePopup();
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
    <div ref={popupRef} className={classes.popup} id="popup" role="dialog" aria-labelledby="popup_title">
      <div id="popup_bar" className={classes.popup_bar}>
        <span id="popup_title">{title}</span>
        <button id="btn_close" className={classes.btn_close} type="button">Close</button>
      </div>
      <div className={classes.popup_content} id="popup_content" />
    </div>
  );
}

export default Popup;

