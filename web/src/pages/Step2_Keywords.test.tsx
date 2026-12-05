import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { Step2_Keywords } from './Step2_Keywords';
import { useAppStore } from '../stores/useAppStore';

// Hoisted shared mocks (vi.mock factories are hoisted, so they can only
// reference variables created with vi.hoisted)
const mocks = vi.hoisted(() => ({
  navigate: vi.fn(),
  extractKeywordsFromJobOffer: vi.fn(),
  hasJobOffer: true,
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

vi.mock('../components/JobOffer', () => ({
  JobOfferLoader: () => <div data-testid="job-offer-loader" />,
}));

vi.mock('../components/Keywords', () => ({
  KeywordDisplay: () => <div data-testid="keyword-display" />,
  KeywordList: () => <div data-testid="keyword-list" />,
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

// Mock the hooks barrel the page imports from ('../hooks').
// The page consumes `hasJobOffer` as a boolean value.
vi.mock('../hooks', () => ({
  useJobOffer: () => ({
    extractKeywordsFromJobOffer: mocks.extractKeywordsFromJobOffer,
    hasJobOffer: mocks.hasJobOffer,
  }),
}));

describe('Step2_Keywords', () => {
  beforeEach(() => {
    // Reset the nested store between tests
    useAppStore.getState().resetAll();
    vi.spyOn(console, 'log').mockImplementation(() => {});
    vi.spyOn(console, 'error').mockImplementation(() => {});
    vi.clearAllMocks();
    mocks.hasJobOffer = true;
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('renders without crashing', () => {
    render(
      <MemoryRouter>
        <Step2_Keywords />
      </MemoryRouter>
    );
    expect(screen.getByTestId('layout')).toBeInTheDocument();
  });

  it('renders page header', () => {
    render(
      <MemoryRouter>
        <Step2_Keywords />
      </MemoryRouter>
    );
    expect(screen.getByRole('heading', { name: 'Step 2: Extracted Keywords' })).toBeInTheDocument();
    expect(
      screen.getByText('Review the keywords extracted from your job offer.')
    ).toBeInTheDocument();
  });

  it('renders all child components', () => {
    render(
      <MemoryRouter>
        <Step2_Keywords />
      </MemoryRouter>
    );
    expect(screen.getByTestId('profile-selector')).toBeInTheDocument();
    expect(screen.getByTestId('job-offer-loader')).toBeInTheDocument();
    expect(screen.getByTestId('keyword-display')).toBeInTheDocument();
    expect(screen.getByTestId('keyword-list')).toBeInTheDocument();
  });

  it('renders Extract Keywords button', () => {
    render(
      <MemoryRouter>
        <Step2_Keywords />
      </MemoryRouter>
    );
    const extractButton = screen.getByRole('button', { name: 'Extract Keywords' });
    expect(extractButton).toBeInTheDocument();
    expect(extractButton).toHaveAttribute('data-variant', 'primary');
  });

  it('renders navigation buttons', () => {
    render(
      <MemoryRouter>
        <Step2_Keywords />
      </MemoryRouter>
    );
    const backButton = screen.getByRole('button', { name: 'Back' });
    const nextButton = screen.getByRole('button', { name: /Next.*Skill Matching/ });

    expect(backButton).toBeInTheDocument();
    expect(backButton).toHaveAttribute('data-variant', 'outline');
    expect(nextButton).toBeInTheDocument();
    expect(nextButton).toHaveAttribute('data-variant', 'primary');
  });

  it('calls extractKeywordsFromJobOffer when Extract button is clicked', async () => {
    render(
      <MemoryRouter>
        <Step2_Keywords />
      </MemoryRouter>
    );
    const extractButton = screen.getByRole('button', { name: 'Extract Keywords' });
    fireEvent.click(extractButton);

    expect(mocks.extractKeywordsFromJobOffer).toHaveBeenCalledTimes(1);
  });

  it('navigates to step1 when Back button is clicked', () => {
    render(
      <MemoryRouter>
        <Step2_Keywords />
      </MemoryRouter>
    );
    const backButton = screen.getByRole('button', { name: 'Back' });
    fireEvent.click(backButton);

    expect(mocks.navigate).toHaveBeenCalledWith('/step1');
  });

  it('navigates to step3 when Next button is clicked', () => {
    render(
      <MemoryRouter>
        <Step2_Keywords />
      </MemoryRouter>
    );
    const nextButton = screen.getByRole('button', { name: /Next.*Skill Matching/ });
    fireEvent.click(nextButton);

    expect(mocks.navigate).toHaveBeenCalledWith('/step3');
  });

  it('disables Extract button when no job offer is loaded', () => {
    mocks.hasJobOffer = false;
    render(
      <MemoryRouter>
        <Step2_Keywords />
      </MemoryRouter>
    );
    const extractButton = screen.getByRole('button', { name: 'Extract Keywords' });
    expect(extractButton).toBeDisabled();
  });

  it('does not extract when Extract button is clicked while disabled (no job offer)', () => {
    // The page disables the Extract button when there is no job offer,
    // so a click on the disabled button must not trigger extraction.
    mocks.hasJobOffer = false;
    render(
      <MemoryRouter>
        <Step2_Keywords />
      </MemoryRouter>
    );
    const extractButton = screen.getByRole('button', { name: 'Extract Keywords' });
    expect(extractButton).toBeDisabled();
    fireEvent.click(extractButton);

    expect(mocks.extractKeywordsFromJobOffer).not.toHaveBeenCalled();
  });

  it('has proper container styling', () => {
    render(
      <MemoryRouter>
        <Step2_Keywords />
      </MemoryRouter>
    );
    const container = screen.getByTestId('layout').firstChild as HTMLElement;
    expect(container).toHaveClass('max-w-4xl', 'mx-auto');
  });

  it('has correct heading hierarchy', () => {
    render(
      <MemoryRouter>
        <Step2_Keywords />
      </MemoryRouter>
    );
    const headings = screen.getAllByRole('heading');
    expect(headings).toHaveLength(1);
    expect(headings[0]).toHaveTextContent('Step 2: Extracted Keywords');
  });

  it('renders help text for keyword extraction', () => {
    render(
      <MemoryRouter>
        <Step2_Keywords />
      </MemoryRouter>
    );
    const helpText = screen.getByText('Click below to extract keywords from the job offer text');
    expect(helpText).toBeInTheDocument();
    expect(helpText).toHaveClass('text-sm', 'text-slate-500');
  });
});
