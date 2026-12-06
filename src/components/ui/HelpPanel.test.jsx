import { beforeEach, describe, expect, it } from 'vitest';
import { render, fireEvent } from '@testing-library/react';
import HelpPanel from './HelpPanel.jsx';

beforeEach(() => {
  localStorage.clear();
  document.body.innerHTML = '';
});

function renderHelpPanel() {
  return render(
    <main>
      <HelpPanel />
    </main>
  );
}

describe('HelpPanel', () => {
  it('renders help panel with context_help_panel id and close button', () => {
    renderHelpPanel();

    const panel = document.getElementById('context_help_panel');
    expect(panel).toBeInTheDocument();
    expect(panel).toHaveAttribute('data-help', 'help');

    const closeButton = document.querySelector('button[data-id="close_button"]');
    expect(closeButton).toBeInTheDocument();
    expect(closeButton).toHaveTextContent('X');
  });

  it('has h3 heading Context Help inside panel', () => {
    renderHelpPanel();

    expect(document.querySelectorAll('h3')).toHaveLength(1);
    expect(document.querySelector('h3').textContent).toBe('Context Help');
  });

  it('closes the panel when close button is clicked', () => {
    renderHelpPanel();

    const panel = document.getElementById('context_help_panel');
    expect(panel).toBeInTheDocument();

    fireEvent.click(document.querySelector('button[data-id="close_button"]'));

    expect(panel.style.display).toBe('none');
  });
});