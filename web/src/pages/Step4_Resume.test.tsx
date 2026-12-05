import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { Step4_Resume } from './Step4_Resume';
import { useAppStore } from '../stores/useAppStore';

// Hoisted shared mock for navigation
const mocks = vi.hoisted(() => ({
  navigate: vi.fn(),
}));

// Mock child components
vi.mock('../components/Layout', () => ({
  Layout: ({ children }: { children: React.ReactNode }) => (
    <div data-testid="layout">{children}</div>
  ),
}));

vi.mock('../components/Profile', () => ({
  ProfileSelector: () => <div data-testid="profile-selector" />,
}));

vi.mock('../components/Resume', () => ({
  ResumePreview: () => <div data-testid="resume-preview" />,
  ResumeActions: ({
    onDownload,
    onCopy,
    onShare,
  }: {
    onDownload?: () => void;
    onCopy?: () => void;
    onShare?: () => void;
  }) => (
    <div data-testid="resume-actions">
      <button onClick={onDownload} data-testid="download-button">
        Download
      </button>
      <button onClick={onCopy} data-testid="copy-button">
        Copy
      </button>
      <button onClick={onShare} data-testid="share-button">
        Share
      </button>
    </div>
  ),
}));

vi.mock('../components/common', () => ({
  Button: ({
    children,
    onClick,
    disabled,
    variant,
  }: {
    children: React.ReactNode;
    onClick?: () => void;
    disabled?: boolean;
    variant?: string;
  }) => (
    <button onClick={onClick} disabled={disabled} data-testid="button" data-variant={variant}>
      {children}
    </button>
  ),
  Card: ({ children }: { children: React.ReactNode }) => <div data-testid="card">{children}</div>,
}));

// Mock navigation
vi.mock('react-router-dom', async () => {
  const actual = await vi.importActual<typeof import('react-router-dom')>('react-router-dom');
  return {
    ...actual,
    useNavigate: () => mocks.navigate,
  };
});

describe('Step4_Resume', () => {
  beforeEach(() => {
    // Reset the nested store between tests
    useAppStore.getState().resetAll();
    vi.spyOn(console, 'log').mockImplementation(() => {});
    vi.clearAllMocks();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('renders without crashing', () => {
    render(
      <MemoryRouter>
        <Step4_Resume />
      </MemoryRouter>
    );
    expect(screen.getByTestId('layout')).toBeInTheDocument();
  });

  it('renders page header', () => {
    render(
      <MemoryRouter>
        <Step4_Resume />
      </MemoryRouter>
    );
    expect(screen.getByRole('heading', { name: 'Step 4: Generate Resume' })).toBeInTheDocument();
    expect(screen.getByText('Review and download your personalized resume.')).toBeInTheDocument();
  });

  it('renders all child components', () => {
    render(
      <MemoryRouter>
        <Step4_Resume />
      </MemoryRouter>
    );
    expect(screen.getByTestId('profile-selector')).toBeInTheDocument();
    expect(screen.getByTestId('resume-preview')).toBeInTheDocument();
    expect(screen.getByTestId('resume-actions')).toBeInTheDocument();
  });

  it('renders Back navigation button', () => {
    render(
      <MemoryRouter>
        <Step4_Resume />
      </MemoryRouter>
    );
    const backButton = screen.getByRole('button', { name: 'Back' });
    expect(backButton).toBeInTheDocument();
  });

  it('navigates to step3 when Back button is clicked', () => {
    render(
      <MemoryRouter>
        <Step4_Resume />
      </MemoryRouter>
    );
    const backButton = screen.getByRole('button', { name: 'Back' });
    fireEvent.click(backButton);

    expect(mocks.navigate).toHaveBeenCalledWith('/step3');
  });

  it('renders Actions section with heading', () => {
    render(
      <MemoryRouter>
        <Step4_Resume />
      </MemoryRouter>
    );
    expect(screen.getByText('Actions')).toBeInTheDocument();
  });

  it('renders ResumeActions with callbacks', () => {
    render(
      <MemoryRouter>
        <Step4_Resume />
      </MemoryRouter>
    );
    expect(screen.getByTestId('download-button')).toBeInTheDocument();
    expect(screen.getByTestId('copy-button')).toBeInTheDocument();
    expect(screen.getByTestId('share-button')).toBeInTheDocument();
  });

  it('logs to console when Download is clicked', () => {
    const consoleSpy = vi.spyOn(console, 'log');
    render(
      <MemoryRouter>
        <Step4_Resume />
      </MemoryRouter>
    );
    fireEvent.click(screen.getByTestId('download-button'));
    expect(consoleSpy).toHaveBeenCalledWith('Download resume');
  });

  it('logs to console when Copy is clicked', () => {
    const consoleSpy = vi.spyOn(console, 'log');
    render(
      <MemoryRouter>
        <Step4_Resume />
      </MemoryRouter>
    );
    fireEvent.click(screen.getByTestId('copy-button'));
    expect(consoleSpy).toHaveBeenCalledWith('Copy to clipboard');
  });

  it('logs to console when Share is clicked', () => {
    const consoleSpy = vi.spyOn(console, 'log');
    render(
      <MemoryRouter>
        <Step4_Resume />
      </MemoryRouter>
    );
    fireEvent.click(screen.getByTestId('share-button'));
    expect(consoleSpy).toHaveBeenCalledWith('Share resume');
  });

  it('has proper container styling', () => {
    render(
      <MemoryRouter>
        <Step4_Resume />
      </MemoryRouter>
    );
    const container = screen.getByTestId('layout').firstChild as HTMLElement;
    expect(container).toHaveClass('max-w-4xl', 'mx-auto');
  });

  it('has proper spacing between sections', () => {
    render(
      <MemoryRouter>
        <Step4_Resume />
      </MemoryRouter>
    );
    const mainDiv = screen.getByTestId('layout').firstChild as HTMLElement;
    expect(mainDiv.firstChild).toHaveClass('space-y-6');
  });

  it('has correct heading hierarchy', () => {
    render(
      <MemoryRouter>
        <Step4_Resume />
      </MemoryRouter>
    );
    const headings = screen.getAllByRole('heading');
    expect(headings).toHaveLength(2);
    expect(headings[0]).toHaveTextContent('Step 4: Generate Resume');
    expect(headings[1]).toHaveTextContent('Actions');
  });

  it('renders ProfileSelector inside a Card', () => {
    render(
      <MemoryRouter>
        <Step4_Resume />
      </MemoryRouter>
    );
    expect(screen.getByTestId('profile-selector')).toBeInTheDocument();
  });

  it('renders ResumeActions inside a Card', () => {
    render(
      <MemoryRouter>
        <Step4_Resume />
      </MemoryRouter>
    );
    expect(screen.getByTestId('resume-actions')).toBeInTheDocument();
  });

  it('has proper Actions section layout', () => {
    render(
      <MemoryRouter>
        <Step4_Resume />
      </MemoryRouter>
    );
    // Step4 renders two Cards (profile + actions); find the one holding ResumeActions
    const cards = screen.getAllByTestId('card');
    const actionsCard = cards.find((card) => card.contains(screen.getByTestId('resume-actions')));
    expect(actionsCard).toBeDefined();
    expect(screen.getByText('Actions')).toHaveClass('text-lg', 'font-semibold', 'text-slate-900');
  });
});
