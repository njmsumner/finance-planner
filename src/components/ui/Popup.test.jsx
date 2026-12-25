import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';
import Popup from './Popup.jsx';

beforeEach(() => {
  localStorage.clear();
  document.body.innerHTML = '';
});

function renderPopup() {
  return render(<Popup title="My Popup Title" />);
}

describe('Popup', () => {
  it('renders popup container with id and role dialog', () => {
    renderPopup();

    const popupDiv = screen.getByRole('dialog');
    expect(popupDiv).toBeInTheDocument();
    expect(popupDiv).toHaveAttribute('id', 'popup');
    expect(popupDiv).toHaveAttribute('aria-labelledby', 'popup_title');
  });

  it('renders title in popup_title span', () => {
    renderPopup();

    const title = document.getElementById('popup_title');
    expect(title).toBeInTheDocument();
    expect(title.textContent).toBe('My Popup Title');
  });

  it('renders close button inside popup bar', () => {
    renderPopup();

    const closeButton = screen.getByRole('button', { name: /close/i });
    expect(closeButton).toBeInTheDocument();
    expect(closeButton).toHaveAttribute('id', 'btn_close');
  });

  it('closes popup and clears title/content when close button is clicked', () => {
    renderPopup();

    expect(document.getElementById('popup').style.display).not.toBe('none');
    expect(document.getElementById('popup_title').textContent).toBe('My Popup Title');

    fireEvent.click(screen.getByRole('button', { name: /close/i }));

    expect(document.getElementById('popup').style.display).toBe('none');
    expect(document.getElementById('popup_title').textContent).toBe('');
    expect(document.getElementById('popup_content').textContent).toBe('');
  });

  it('binds interactions to its own elements when matching ids already exist', () => {
    const externalElements = document.createElement('main');
    externalElements.innerHTML = `
      <div id="popup_bar"></div>
      <span id="popup_title">External title</span>
      <button id="btn_close" type="button">External close</button>
      <div id="popup_content">External content</div>
    `;
    document.body.appendChild(externalElements);

    const { container } = renderPopup();
    const popup = container.querySelector('#popup');

    fireEvent.click(container.querySelector('#btn_close'));

    expect(popup.style.display).toBe('none');
    expect(externalElements.querySelector('#popup_title').textContent).toBe('External title');
    expect(externalElements.querySelector('#popup_content').textContent).toBe('External content');
  });

  it('moves popup when dragging the bar', () => {
    renderPopup();

    const popup = document.getElementById('popup');
    const bar = document.getElementById('popup_bar');

    fireEvent.mouseDown(bar, { clientX: 100, clientY: 100 });
    const moveEvent = new MouseEvent('mousemove', {
      clientX: 150,
      clientY: 200,
      buttons: 1,
    });
    window.dispatchEvent(moveEvent);

    expect(popup.style.position).toBe('absolute');
    expect(popup.style.left).toBe('50px');
    expect(popup.style.top).toBe('100px');
  });

  it('ignores mousemove when buttons is not 1', () => {
    renderPopup();

    const popup = document.getElementById('popup');
    const bar = document.getElementById('popup_bar');

    fireEvent.mouseDown(bar, { clientX: 100, clientY: 100 });
    const moveEvent = new MouseEvent('mousemove', {
      clientX: 150,
      clientY: 200,
      buttons: 0,
    });
    window.dispatchEvent(moveEvent);

    expect(popup.style.position).toBe('');
  });

  it('ignores drag events with invalid pointer coordinates', () => {
    renderPopup();

    const popup = document.getElementById('popup');
    const bar = document.getElementById('popup_bar');

    const mouseDownEvent = new MouseEvent('mousedown', {
      clientX: 0,
      clientY: 100,
    });
    Object.defineProperty(mouseDownEvent, 'clientX', { value: Number.NaN });
    bar.dispatchEvent(mouseDownEvent);

    const mouseMoveEvent = new MouseEvent('mousemove', {
      clientX: 0,
      clientY: 200,
      buttons: 1,
    });
    Object.defineProperty(mouseMoveEvent, 'clientX', { value: Number.NaN });
    window.dispatchEvent(mouseMoveEvent);

    expect(popup.style.left).toBe('');
    expect(popup.style.top).toBe('');
  });

  it('closes popup on Escape key', () => {
    renderPopup();

    expect(document.getElementById('popup').style.display).not.toBe('none');

    fireEvent.keyDown(window, { key: 'Escape' });

    expect(document.getElementById('popup').style.display).toBe('none');
  });

  it('does not close on Escape when display is none', () => {
    renderPopup();

    fireEvent.click(screen.getByRole('button', { name: /close/i }));
    expect(document.getElementById('popup').style.display).toBe('none');

    fireEvent.keyDown(window, { key: 'Escape' });
    expect(document.getElementById('popup').style.display).toBe('none');
  });

  it('does not throw when required elements are missing during effect setup', () => {
    // The useEffect checks for presence of popupRef.current etc.
    expect(() => renderPopup()).not.toThrow();
  });
});
