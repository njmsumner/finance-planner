import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it } from 'vitest';
import Popup from './Popup.jsx';

beforeEach(() => {
  localStorage.clear();
  document.body.innerHTML = '';
});

function renderPopup() {
  return render(<Popup title="My Popup Title" />);
}

function openPopup(opener = document.activeElement) {
  window.dispatchEvent(
    new CustomEvent('planner:help-popup-open', {
      detail: { opener, title: 'My Popup Title', content: '<p>Help content</p>' },
    }),
  );
  return document.getElementById('popup');
}

describe('Popup', () => {
  it('opens as a named modal, focuses its close control, and restores focus on close', async () => {
    const user = userEvent.setup();
    const opener = document.createElement('button');
    opener.textContent = 'Open help';
    document.body.appendChild(opener);
    opener.focus();
    renderPopup();

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    const dialog = openPopup(opener);

    expect(screen.getByRole('dialog', { name: 'My Popup Title' })).toHaveAttribute('aria-modal', 'true');
    expect(screen.getByRole('button', { name: 'Close help' })).toHaveFocus();

    await user.click(screen.getByRole('button', { name: 'Close help' }));

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(dialog).not.toHaveAttribute('open');
    expect(opener).toHaveFocus();
  });

  it('exposes the popup title as its accessible name while open', () => {
    renderPopup();
    openPopup();

    const dialog = screen.getByRole('dialog', { name: 'My Popup Title' });
    expect(dialog).toHaveAttribute('id', 'popup');
    expect(dialog).toHaveAttribute('aria-labelledby', 'popup_title');
    expect(document.getElementById('popup_content')).toHaveTextContent('Help content');
  });

  it('closes popup and clears title/content when close button is clicked', async () => {
    const user = userEvent.setup();
    renderPopup();
    openPopup();

    await user.click(screen.getByRole('button', { name: 'Close help' }));

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(document.getElementById('popup_title').textContent).toBe('');
    expect(document.getElementById('popup_content').textContent).toBe('');
  });

  it('binds interactions to its own elements when matching ids already exist', async () => {
    const externalElements = document.createElement('main');
    externalElements.innerHTML = `
      <div id="popup_bar"></div>
      <span id="popup_title">External title</span>
      <button id="btn_close" type="button">External close</button>
      <div id="popup_content">External content</div>
    `;
    document.body.appendChild(externalElements);

    const { container } = renderPopup();
    openPopup();
    const popup = container.querySelector('#popup');

    await userEvent.click(container.querySelector('#btn_close'));

    expect(popup).not.toHaveAttribute('open');
    expect(externalElements.querySelector('#popup_title').textContent).toBe('External title');
    expect(externalElements.querySelector('#popup_content').textContent).toBe('External content');
  });

  it('moves popup when dragging the bar', () => {
    renderPopup();
    openPopup();

    const popup = document.getElementById('popup');
    const bar = document.getElementById('popup_bar');
    fireEvent.mouseDown(bar, { clientX: 100, clientY: 100 });
    window.dispatchEvent(new MouseEvent('mousemove', { clientX: 150, clientY: 200, buttons: 1 }));

    expect(popup.style.position).toBe('absolute');
    expect(popup.style.left).toBe('50px');
    expect(popup.style.top).toBe('100px');
  });

  it('ignores mousemove when buttons is not 1', () => {
    renderPopup();
    openPopup();

    const popup = document.getElementById('popup');
    fireEvent.mouseDown(document.getElementById('popup_bar'), { clientX: 100, clientY: 100 });
    window.dispatchEvent(new MouseEvent('mousemove', { clientX: 150, clientY: 200, buttons: 0 }));

    expect(popup.style.position).toBe('');
  });

  it('ignores drag events with invalid pointer coordinates', () => {
    renderPopup();
    openPopup();

    const popup = document.getElementById('popup');
    const mouseDownEvent = new MouseEvent('mousedown', { clientX: 0, clientY: 100 });
    Object.defineProperty(mouseDownEvent, 'clientX', { value: Number.NaN });
    document.getElementById('popup_bar').dispatchEvent(mouseDownEvent);

    const mouseMoveEvent = new MouseEvent('mousemove', { clientX: 0, clientY: 200, buttons: 1 });
    Object.defineProperty(mouseMoveEvent, 'clientX', { value: Number.NaN });
    window.dispatchEvent(mouseMoveEvent);

    expect(popup.style.left).toBe('');
    expect(popup.style.top).toBe('');
  });

  it('closes popup on Escape and restores focus', () => {
    const opener = document.createElement('button');
    opener.textContent = 'Open help';
    document.body.appendChild(opener);
    opener.focus();
    renderPopup();
    openPopup(opener);

    fireEvent.keyDown(document.getElementById('popup'), { key: 'Escape' });

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(opener).toHaveFocus();
  });

  it('does not throw when required elements are missing during effect setup', () => {
    expect(() => renderPopup()).not.toThrow();
  });
});
