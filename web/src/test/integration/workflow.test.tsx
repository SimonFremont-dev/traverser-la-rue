import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { Step1_LoadJobOffer } from '../../pages/Step1_LoadJobOffer';
import { Step2_Keywords } from '../../pages/Step2_Keywords';
import { Step3_SkillMatching } from '../../pages/Step3_SkillMatching';
import { Step4_Resume } from '../../pages/Step4_Resume';
import { useAppStore } from '../../stores/useAppStore';

// Hoisted shared mock for navigation
const mocks = vi.hoisted(() => ({
  navigate: vi.fn(),
}));

// Mock all child components
vi.mock('../../components/Layout', () => ({
  Layout: ({ children }: { children: React.ReactNode }) => (
    <div data-testid="layout">{children}</div>
  ),
}));

vi.mock('../../components/Profile', () => ({
  ProfileSelector: () => <div data-testid="profile-selector" />,
}));

vi.mock('../../components/JobOffer', () => ({
  JobOfferLoader: () => <div data-testid="job-offer-loader" />,
  UrlFetcher: () => <div data-testid="url-fetcher" />,
}));

vi.mock('../../components/Keywords', () => ({
  KeywordDisplay: () => <div data-testid="keyword-display" />,
  KeywordList: () => <div data-testid="keyword-list" />,
}));

vi.mock('../../components/Skills', () => ({
  SkillMatcher: () => <div data-testid="skill-matcher" />,
  SkillAdder: () => <div data-testid="skill-adder" />,
}));

vi.mock('../../components/Resume', () => ({
  ResumePreview: () => <div data-testid="resume-preview" />,
  ResumeActions: () => <div data-testid="resume-actions" />,
}));

vi.mock('../../components/common', () => ({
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

// Mock navigation (keep the rest of react-router-dom, e.g. MemoryRouter)
vi.mock('react-router-dom', async () => {
  const actual = await vi.importActual<typeof import('react-router-dom')>('react-router-dom');
  return {
    ...actual,
    useNavigate: () => mocks.navigate,
  };
});

const pages = [Step1_LoadJobOffer, Step2_Keywords, Step3_SkillMatching, Step4_Resume];

describe('Workflow Integration Tests', () => {
  beforeEach(() => {
    // Reset the nested store between tests
    useAppStore.getState().resetAll();
    vi.spyOn(console, 'log').mockImplementation(() => {});
    vi.clearAllMocks();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('should render all 4 pages without crashing', () => {
    pages.forEach((Component) => {
      expect(() => {
        render(
          <MemoryRouter>
            <Component />
          </MemoryRouter>
        );
      }).not.toThrow();
    });
  });

  it('should have consistent container styling across all pages', () => {
    pages.forEach((Component) => {
      render(
        <MemoryRouter>
          <Component />
        </MemoryRouter>
      );
    });
    // All 4 pages are mounted in this test, so query all layouts
    const layouts = screen.getAllByTestId('layout');
    expect(layouts).toHaveLength(4);
    layouts.forEach((layout) => {
      const container = layout.firstChild as HTMLElement;
      expect(container).toHaveClass('max-w-4xl', 'mx-auto');
    });
  });

  it('should have ProfileSelector on all pages', () => {
    pages.forEach((Component) => {
      render(
        <MemoryRouter>
          <Component />
        </MemoryRouter>
      );
    });
    expect(screen.getAllByTestId('profile-selector')).toHaveLength(4);
  });

  it('should have consistent spacing (space-y-6) across all pages', () => {
    pages.forEach((Component) => {
      render(
        <MemoryRouter>
          <Component />
        </MemoryRouter>
      );
    });
    const layouts = screen.getAllByTestId('layout');
    expect(layouts).toHaveLength(4);
    layouts.forEach((layout) => {
      const mainDiv = layout.firstChild as HTMLElement;
      expect(mainDiv.firstChild).toHaveClass('space-y-6');
    });
  });

  it('should navigate correctly between steps', () => {
    // Step 2: Back -> /step1
    let { unmount } = render(
      <MemoryRouter>
        <Step2_Keywords />
      </MemoryRouter>
    );
    fireEvent.click(screen.getByRole('button', { name: 'Back' }));
    expect(mocks.navigate).toHaveBeenCalledWith('/step1');
    unmount();

    // Step 2: Next -> /step3
    mocks.navigate.mockClear();
    ({ unmount } = render(
      <MemoryRouter>
        <Step2_Keywords />
      </MemoryRouter>
    ));
    fireEvent.click(screen.getByRole('button', { name: /Next.*Skill Matching/ }));
    expect(mocks.navigate).toHaveBeenCalledWith('/step3');
    unmount();

    // Step 3: Back -> /step2
    mocks.navigate.mockClear();
    ({ unmount } = render(
      <MemoryRouter>
        <Step3_SkillMatching />
      </MemoryRouter>
    ));
    fireEvent.click(screen.getByRole('button', { name: 'Back' }));
    expect(mocks.navigate).toHaveBeenCalledWith('/step2');
    unmount();

    // Step 3: Next -> /step4
    mocks.navigate.mockClear();
    ({ unmount } = render(
      <MemoryRouter>
        <Step3_SkillMatching />
      </MemoryRouter>
    ));
    fireEvent.click(screen.getByRole('button', { name: /Next.*Generate Resume/ }));
    expect(mocks.navigate).toHaveBeenCalledWith('/step4');
    unmount();

    // Step 4: Back -> /step3
    mocks.navigate.mockClear();
    ({ unmount } = render(
      <MemoryRouter>
        <Step4_Resume />
      </MemoryRouter>
    ));
    fireEvent.click(screen.getByRole('button', { name: 'Back' }));
    expect(mocks.navigate).toHaveBeenCalledWith('/step3');
    unmount();
  });

  it('should have correct page titles', () => {
    render(
      <MemoryRouter>
        <Step1_LoadJobOffer />
      </MemoryRouter>
    );
    expect(screen.getByRole('heading', { name: 'Step 1: Load Job Offer' })).toBeInTheDocument();

    render(
      <MemoryRouter>
        <Step2_Keywords />
      </MemoryRouter>
    );
    expect(screen.getByRole('heading', { name: 'Step 2: Extracted Keywords' })).toBeInTheDocument();

    render(
      <MemoryRouter>
        <Step3_SkillMatching />
      </MemoryRouter>
    );
    expect(screen.getByRole('heading', { name: 'Step 3: Skill Matching' })).toBeInTheDocument();

    render(
      <MemoryRouter>
        <Step4_Resume />
      </MemoryRouter>
    );
    expect(screen.getByRole('heading', { name: 'Step 4: Generate Resume' })).toBeInTheDocument();
  });
});
