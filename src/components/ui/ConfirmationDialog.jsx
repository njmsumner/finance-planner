import { useEffect, useRef, useState } from 'react';
import { CONFIRMATION_EVENT } from '../../utils/confirmation.js';
import classes from './ConfirmationDialog.module.css';

function ConfirmationDialog() {
  const [request, setRequest] = useState(null);
  const dialogRef = useRef(null);
  const cancelButtonRef = useRef(null);
  const requestRef = useRef(null);

  useEffect(() => {
    function handleRequest(event) {
      const nextRequest = event.detail;
      if (!nextRequest || typeof nextRequest.resolve !== 'function') return;
      if (requestRef.current) requestRef.current.resolve(false);
      nextRequest.handled = true;
      requestRef.current = nextRequest;
      setRequest(nextRequest);
    }

    window.addEventListener(CONFIRMATION_EVENT, handleRequest);
    return () => {
      window.removeEventListener(CONFIRMATION_EVENT, handleRequest);
      requestRef.current?.resolve(false);
      requestRef.current = null;
    };
  }, []);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog || !request) return;
    if (!dialog.open) {
      if (typeof dialog.showModal === 'function') dialog.showModal();
      else dialog.setAttribute('open', '');
    }
    cancelButtonRef.current?.focus();
  }, [request]);

  function resolveRequest(confirmed) {
    const activeRequest = requestRef.current;
    if (!activeRequest) return;
    requestRef.current = null;
    if (dialogRef.current?.open && typeof dialogRef.current.close === 'function') dialogRef.current.close();
    else dialogRef.current?.removeAttribute('open');
    setRequest(null);
    activeRequest.resolve(confirmed);
    if (activeRequest.opener instanceof HTMLElement && activeRequest.opener.isConnected) {
      activeRequest.opener.focus();
    }
  }

  if (!request) return null;

  return (
    <dialog
      ref={dialogRef}
      className={classes.dialog}
      aria-labelledby="confirmation-title"
      aria-describedby="confirmation-message"
      onCancel={(event) => {
        event.preventDefault();
        resolveRequest(false);
      }}
      onKeyDown={(event) => {
        if (event.key === 'Escape') {
          event.preventDefault();
          resolveRequest(false);
        }
      }}
    >
      <h2 id="confirmation-title">{request.title}</h2>
      <p id="confirmation-message">{request.message}</p>
      <div className={classes.actions}>
        <button ref={cancelButtonRef} type="button" onClick={() => resolveRequest(false)}>
          Cancel
        </button>
        <button className={classes.destructive} type="button" onClick={() => resolveRequest(true)}>
          {request.confirmLabel}
        </button>
      </div>
    </dialog>
  );
}

export default ConfirmationDialog;
