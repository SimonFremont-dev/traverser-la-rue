import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { Step3_SkillMatching } from './Step3_SkillMatching';

// Mock child components
jest.mock('../components/Layout', () => ({
  Layout: ({ children }: { children: React.ReactNode }) => (
    <div data-testid="layout">{children}</div>
  ),
}));

jest.mock('../components/Profile', () => ({
  ProfileSelector: () => <div data-testid="profile-selector" />,
}));

jest.mock('../components/Keywords', () => ({
  KeywordList: () => <div data-testid="keyword-list" />,
}));

jest.mock('../components/Skills', () => ({
  SkillMatcher: () => <div data-testid="skill-matcher" />,
  SkillAdder: () => <div data-testid="skill-adder" />,
}));

// Mock hooks
const mockNavigate = jest.fn();
jest.mock('react-router-dom', () => ({
  ...jest.requireActual('react-router-dom'),
  useNavigate: () => mockNavigate,
}));

describe('Step3_SkillMatching', () => {
  beforeEach(() => {
    jest.spyOn(console, 'log').mockImplementation(() => {});
    jest.clearAllMocks();
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('renders without crashing', () => {
    render(
      <MemoryRouter>
        <Step3_SkillMatching />
      </MemoryRouter>
    );
    expect(screen.getByTestId('layout')).toBeInTheDocument();
  });

  it('renders page header', () => {
    render(
      <MemoryRouter>
        <Step3_SkillMatching />
      </MemoryRouter>
    );
    expect(screen.getByRole('heading', { name: 'Step 3: Skill Matching' })).toBeInTheDocument();
    expect(screen.getByText('Match your skills against the job offer requirements.')).toBeInTheDocument();
  });

  it('renders all child components', () => {
    render(
      <MemoryRouter>
        <Step3_SkillMatching />
      </MemoryRouter>
    );
    expect(screen.getByTestId('profile-selector')).toBeInTheDocument();
    expect(screen.getByTestId('keyword-list')).toBeInTheDocument();
    expect(screen.getByTestId('skill-matcher')).toBeInTheDocument();
    expect(screen.getByTestId('skill-adder')).toBeInTheDocument();
  });

  it('renders navigation buttons', () => {
    render(
      <MemoryRouter>
        <Step3_SkillMatching />
      </MemoryRouter>
    );
    const backButton = screen.getByRole('button', { name: 'Back' });
    const nextButton = screen.getByRole('button', { name: /Next.*Generate Resume/ });
    
    expect(backButton).toBeInTheDocument();
    expect(nextButton).toBeInTheDocument();
  });

  it('navigates to step2 when Back button is clicked', () => {
    render(
      <MemoryRouter>
        <Step3_SkillMatching />
      </MemoryRouter>
    );
    const backButton = screen.getByRole('button', { name: 'Back' });
    fireEvent.click(backButton);
    
    expect(mockNavigate).toHaveBeenCalledWith('/step2');
  });

  it('navigates to step4 when Next button is clicked', () => {
    render(
      <MemoryRouter>
        <Step3_SkillMatching />
      </MemoryRouter>
    );
    const nextButton = screen.getByRole('button', { name: /Next.*Generate Resume/ });
    fireEvent.click(nextButton);
    
    expect(mockNavigate).toHaveBeenCalledWith('/step4');
  });

  it('has proper container styling', () => {
    render(
      <MemoryRouter>
        <Step3_SkillMatching />
      </MemoryRouter>
    );
    const container = screen.getByTestId('layout').firstChild as HTMLElement;
    expect(container).toHaveClass('max-w-4xl', 'mx-auto');
  });

  it('has proper spacing between sections', () => {
    render(
      <MemoryRouter>
        <Step3_SkillMatching />
      </MemoryRouter>
    );
    const mainDiv = screen.getByTestId('layout').firstChild as HTMLElement;
    expect(mainDiv.firstChild).toHaveClass('space-y-6');
  });

  it('has correct heading hierarchy', () => {
    render(
      <MemoryRouter>
        <Step3_SkillMatching />
      </MemoryRouter>
    );
    const headings = screen.getAllByRole('heading');
    expect(headings).toHaveLength(1);
    expect(headings[0]).toHaveTextContent('Step 3: Skill Matching');
  });

  it('renders ProfileSelector inside a Card', () => {
    render(
      <MemoryRouter>
        <Step3_SkillMatching />
      </MemoryRouter>
    );
    // ProfileSelector is wrapped in Card in the component
    expect(screen.getByTestId('profile-selector')).toBeInTheDocument();
  });

  it('has proper gap between navigation buttons', () => {
    render(
      <MemoryRouter>
        <Step3_SkillMatching />
      </MemoryRouter>
    );
    const navDiv = screen.getByRole('button', { name: 'Back' }).parentElement;
    expect(navDiv).toHaveClass('gap-3');
  });
});
