import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { Step1_LoadJobOffer } from '../../pages/Step1_LoadJobOffer';
import { Step2_Keywords } from '../../pages/Step2_Keywords';
import { Step3_SkillMatching } from '../../pages/Step3_SkillMatching';
import { Step4_Resume } from '../../pages/Step4_Resume';

// Mock all child components
jest.mock('../../components/Layout', () => ({
  Layout: ({ children }: { children: React.ReactNode }) => (
    <div data-testid="layout">{children}</div>
  ),
}));

jest.mock('../../components/Profile', () => ({
  ProfileSelector: () => <div data-testid="profile-selector" />,
}));

jest.mock('../../components/JobOffer', () => ({
  JobOfferLoader: () => <div data-testid="job-offer-loader" />,
  UrlFetcher: () => <div data-testid="url-fetcher" />,
}));

jest.mock('../../components/Keywords', () => ({
  KeywordDisplay: () => <div data-testid="keyword-display" />,
  KeywordList: () => <div data-testid="keyword-list" />,
}));

jest.mock('../../components/Skills', () => ({
  SkillMatcher: () => <div data-testid="skill-matcher" />,
  SkillAdder: () => <div data-testid="skill-adder" />,
}));

jest.mock('../../components/Resume', () => ({
  ResumePreview: () => <div data-testid="resume-preview" />,
  ResumeActions: () => <div data-testid="resume-actions" />,
}));

jest.mock('../../components/common', () => ({
  Button: ({ children, onClick, disabled, variant }: { children: React.ReactNode; onClick?: () => void; disabled?: boolean; variant?: string }) => (
    <button onClick={onClick} disabled={disabled} data-testid="button" data-variant={variant}>
      {children}
    </button>
  ),
  Card: ({ children }: { children: React.ReactNode }) => (
    <div data-testid="card">{children}</div>
  ),
}));

const mockNavigate = jest.fn();
jest.mock('react-router-dom', () => ({
  ...jest.requireActual('react-router-dom'),
  useNavigate: () => mockNavigate,
}));

describe('Workflow Integration Tests', () => {
  beforeEach(() => {
    jest.spyOn(console, 'log').mockImplementation(() => {});
    jest.clearAllMocks();
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('should render all 4 pages without crashing', () => {
    const pages = [Step1_LoadJobOffer, Step2_Keywords, Step3_SkillMatching, Step4_Resume];
    pages.forEach(Component => {
      expect(() => {
        render(<MemoryRouter><Component /></MemoryRouter>);
      }).not.toThrow();
    });
  });

  it('should have consistent container styling across all pages', () => {
    const pages = [Step1_LoadJobOffer, Step2_Keywords, Step3_SkillMatching, Step4_Resume];
    pages.forEach(Component => {
      render(<MemoryRouter><Component /></MemoryRouter>);
      const container = screen.getByTestId('layout').firstChild as HTMLElement;
      expect(container).toHaveClass('max-w-4xl', 'mx-auto');
    });
  });

  it('should have ProfileSelector on all pages', () => {
    const pages = [Step1_LoadJobOffer, Step2_Keywords, Step3_SkillMatching, Step4_Resume];
    pages.forEach(Component => {
      render(<MemoryRouter><Component /></MemoryRouter>);
      expect(screen.getByTestId('profile-selector')).toBeInTheDocument();
    });
  });

  it('should have consistent spacing (space-y-6) across all pages', () => {
    const pages = [Step1_LoadJobOffer, Step2_Keywords, Step3_SkillMatching, Step4_Resume];
    pages.forEach(Component => {
      render(<MemoryRouter><Component /></MemoryRouter>);
      const mainDiv = screen.getByTestId('layout').firstChild as HTMLElement;
      expect(mainDiv.firstChild).toHaveClass('space-y-6');
    });
  });

  it('should navigate correctly between steps', () => {
    render(<MemoryRouter><Step2_Keywords /></MemoryRouter>);
    fireEvent.click(screen.getByRole('button', { name: 'Back' }));
    expect(mockNavigate).toHaveBeenCalledWith('/step1');

    mockNavigate.mockClear();
    render(<MemoryRouter><Step2_Keywords /></MemoryRouter>);
    fireEvent.click(screen.getByRole('button', { name: /Next.*Skill Matching/ }));
    expect(mockNavigate).toHaveBeenCalledWith('/step3');

    mockNavigate.mockClear();
    render(<MemoryRouter><Step3_SkillMatching /></MemoryRouter>);
    fireEvent.click(screen.getByRole('button', { name: 'Back' }));
    expect(mockNavigate).toHaveBeenCalledWith('/step2');

    mockNavigate.mockClear();
    render(<MemoryRouter><Step3_SkillMatching /></MemoryRouter>);
    fireEvent.click(screen.getByRole('button', { name: /Next.*Generate Resume/ }));
    expect(mockNavigate).toHaveBeenCalledWith('/step4');

    mockNavigate.mockClear();
    render(<MemoryRouter><Step4_Resume /></MemoryRouter>);
    fireEvent.click(screen.getByRole('button', { name: 'Back' }));
    expect(mockNavigate).toHaveBeenCalledWith('/step3');
  });

  it('should have correct page titles', () => {
    render(<MemoryRouter><Step1_LoadJobOffer /></MemoryRouter>);
    expect(screen.getByRole('heading', { name: 'Step 1: Load Job Offer' })).toBeInTheDocument();

    render(<MemoryRouter><Step2_Keywords /></MemoryRouter>);
    expect(screen.getByRole('heading', { name: 'Step 2: Extracted Keywords' })).toBeInTheDocument();

    render(<MemoryRouter><Step3_SkillMatching /></MemoryRouter>);
    expect(screen.getByRole('heading', { name: 'Step 3: Skill Matching' })).toBeInTheDocument();

    render(<MemoryRouter><Step4_Resume /></MemoryRouter>);
    expect(screen.getByRole('heading', { name: 'Step 4: Generate Resume' })).toBeInTheDocument();
  });
});
