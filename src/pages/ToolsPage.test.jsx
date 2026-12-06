import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import ToolsPage from './ToolsPage.jsx';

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

    expect(screen.getByRole('heading', { name: 'Tools Page' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Mortgage Payment Calculator' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Amortization Calculator' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Accumulation Calculator' })).toBeInTheDocument();
  });

  it('renders the version info in the status bar', () => {
    renderToolsPage();
    expect(document.getElementById('statusbar')).toBeInTheDocument();
  });

  it('opens the tools help popup when the help button is clicked', async () => {
    const user = userEvent.setup();
    renderToolsPage();

    const helpButton = screen.getByRole('button', { name: 'Help' });
    expect(helpButton).toHaveAttribute('data-id', 'help_button');
    expect(helpButton).toHaveAttribute('data-help', 'tools');

    await user.click(helpButton);

    expect(openPopupMock).toHaveBeenCalledTimes(1);
    expect(openPopupMock).toHaveBeenCalledWith('tools');
  });
});
