import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import HelpPanel from './HelpPanel.jsx';

const HELP_PANEL_ID = 'context_help_panel';
const HELP_PANEL_DATA_VALUE = 'help';
const CLOSE_BUTTON_NAME = 'X';
const PANEL_HEADING = 'Context Help';

function renderHelpPanel() {
  return render(
    <main>
      <HelpPanel />
    </main>,
  );
}

describe('HelpPanel', () => {
  it('renders help panel with context_help_panel id and close button', () => {
    const { container } = renderHelpPanel();

    const panel = container.querySelector(`#${HELP_PANEL_ID}`);
    expect(panel).toBeInTheDocument();
    expect(panel).toHaveAttribute('data-help', HELP_PANEL_DATA_VALUE);

    const closeButton = screen.getByRole('button', { name: CLOSE_BUTTON_NAME });
    expect(closeButton).toBeInTheDocument();
  });

  it('has h3 heading Context Help inside panel', () => {
    renderHelpPanel();

    expect(screen.getByRole('heading', { level: 3, name: PANEL_HEADING })).toBeInTheDocument();
  });

  it('closes the panel when close button is clicked', () => {
    const { container } = renderHelpPanel();

    const panel = container.querySelector(`#${HELP_PANEL_ID}`);
    expect(panel).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: CLOSE_BUTTON_NAME }));

    expect(panel.style.display).toBe('none');
  });
});
