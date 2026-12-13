import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import ToolsPage from './ToolsPage.jsx';

const PAGE_HEADING = 'Tools Page';
const TOOL_PANEL_HEADINGS = [
  'Mortgage Payment Calculator',
  'Amortization Calculator',
  'Accumulation Calculator',
];
const HELP_BUTTON_NAME = 'Help';
const HELP_TOPIC = 'tools';
const STATUS_BAR_ID = 'statusbar';

const { openPopupMock } = vi.hoisted(() => ({ openPopupMock: vi.fn() }));

vi.mock('../utils/popup-utils.js', () => ({
  PopupUtils: () => ({ openPopup: openPopupMock }),
}));

beforeEach(() => {
  localStorage.clear();
  openPopupMock.mockClear();
});

function renderToolsPage() {
  return render(
    <main>
      <ToolsPage />
    </main>,
  );
}

describe('ToolsPage', () => {
  it('renders the tools heading and the three tool panels', () => {
    renderToolsPage();

    expect(screen.getByRole('heading', { name: PAGE_HEADING })).toBeInTheDocument();
    TOOL_PANEL_HEADINGS.forEach((name) => {
      expect(screen.getByRole('heading', { name })).toBeInTheDocument();
    });
  });

  it('renders the version info in the status bar', () => {
    renderToolsPage();

    expect(document.getElementById(STATUS_BAR_ID)).toBeInTheDocument();
    expect(screen.getByRole('img', { name: 'React' })).toBeInTheDocument();
  });

  it('opens the tools help popup when the help button is clicked', async () => {
    const user = userEvent.setup();
    renderToolsPage();

    const helpButton = screen.getByRole('button', { name: HELP_BUTTON_NAME });
    expect(helpButton).toHaveAttribute('data-id', 'help_button');
    expect(helpButton).toHaveAttribute('data-help', HELP_TOPIC);

    await user.click(helpButton);

    expect(openPopupMock).toHaveBeenCalledTimes(1);
    expect(openPopupMock).toHaveBeenCalledWith(HELP_TOPIC);
  });
});
