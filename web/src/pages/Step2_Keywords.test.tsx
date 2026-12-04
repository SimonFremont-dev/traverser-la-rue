import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { Step2_Keywords } from './Step2_Keywords';

// Mock child components
jest.mock('../components/Layout', () => ({
  Layout: ({ children }: { children: React.ReactNode }) => (
    <div data-testid="layout">{children}</div>
  ),
}));

jest.mock('../components/Profile', () => ({
  ProfileSelector: () => <div data-testid="profile-selector" />,
}));

jest.mock('../components/JobOffer', () => ({
  JobOfferLoader: () => <div data-testid="job-offer-loader" />,
}));

jest.mock('../components/Keywords', () => ({
  KeywordDisplay: () => <div data-testid="keyword-display" />,
  KeywordList: () => <div data-testid="keyword-list" />,
}));

jest.mock('../components/common', () => ({
  Button: ({ children, onClick, disabled, variant }: { children: React.ReactNode; onClick?: () => void; disabled?: boolean; variant?: string }) => (
    <button onClick={onClick} disabled={disabled} data-testid="button" data-variant={variant}>
      {children}
    </button>
  ),
  Card: ({ children }: { children: React.ReactNode }) => (
    <div data-testid="card">{children}</div>
  ),
}));

// Mock hooks
const mockNavigate = jest.fn();
jest.mock('react-router-dom', () => ({
  ...jest.requireActual('react-router-dom'),
  useNavigate: () => mockNavigate,
}));

const mockExtractKeywordsFromJobOffer = jest.fn();
const mockHasJobOffer = true;
jest.mock('../hooks/useJobOffer', () => ({
  useJobOffer: () => ({
    extractKeywordsFromJobOffer: mockExtractKeywordsFromJobOffer,
    hasJobOffer: mockHasJobOffer,
  }),
}));

describe('Step2_Keywords', () => {
  beforeEach(() => {
    jest.spyOn(console, 'log').mockImplementation(() => {});
    jest.spyOn(console, 'error').mockImplementation(() => {});
    jest.clearAllMocks();
  });

  afterEach(() => {
    jest.restoreAllMocks();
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
    expect(screen.getByText('Review the keywords extracted from your job offer.')).toBeInTheDocument();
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
    
    expect(mockExtractKeywordsFromJobOffer).toHaveBeenCalledTimes(1);
  });

  it('navigates to step1 when Back button is clicked', () => {
    render(
      <MemoryRouter>
        <Step2_Keywords />
      </MemoryRouter>
    );
    const backButton = screen.getByRole('button', { name: 'Back' });
    fireEvent.click(backButton);
    
    expect(mockNavigate).toHaveBeenCalledWith('/step1');
  });

  it('navigates to step3 when Next button is clicked', () => {
    render(
      <MemoryRouter>
        <Step2_Keywords />
      </MemoryRouter>
    );
    const nextButton = screen.getByRole('button', { name: /Next.*Skill Matching/ });
    fireEvent.click(nextButton);
    
    expect(mockNavigate).toHaveBeenCalledWith('/step3');
  });

  it('disables Extract button when no job offer is loaded', () => {
    mockHasJobOffer = false;
    render(
      <MemoryRouter>
        <Step2_Keywords />
      </MemoryRouter>
    );
    const extractButton = screen.getByRole('button', { name: 'Extract Keywords' });
    expect(extractButton).toBeDisabled();
  });

  it('shows alert when trying to extract without job offer', () => {
    const alertSpy = jest.spyOn(window, 'alert').mockImplementation(() => {});
    mockHasJobOffer = false;
    render(
      <MemoryRouter>
        <Step2_Keywords />
      </MemoryRouter>
    );
    const extractButton = screen.getByRole('button', { name: 'Extract Keywords' });
    fireEvent.click(extractButton);
    
    expect(alertSpy).toHaveBeenCalledWith('Please load a job offer first');
    alertSpy.mockRestore();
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
