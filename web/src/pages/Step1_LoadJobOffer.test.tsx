import React from 'react';
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { Step1_LoadJobOffer } from './Step1_LoadJobOffer';

// Mock child components
jest.mock('../components/Layout', () => ({
  Layout: ({ children }: { children: React.ReactNode }) => (
    <div data-testid="layout">{children}</div>
  ),
}));

jest.mock('../components/JobOffer', () => ({
  JobOfferLoader: ({ onLoad }: { onLoad?: () => void }) => (
    <div data-testid="job-offer-loader"/>
  ),
  UrlFetcher: () => <div data-testid="url-fetcher" />,
}));

jest.mock('../components/Profile', () => ({
  ProfileSelector: () => <div data-testid="profile-selector" />,
}));

jest.mock('../components/common', () => ({
  Card: ({ children }: { children: React.ReactNode }) => (
    <div data-testid="card">{children}</div>
  ),
}));

describe('Step1_LoadJobOffer', () => {
  beforeEach(() => {
    jest.spyOn(console, 'log').mockImplementation(() => {});
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('renders without crashing', () => {
    render(
      <MemoryRouter>
        <Step1_LoadJobOffer />
      </MemoryRouter>
    );
    expect(screen.getByTestId('layout')).toBeInTheDocument();
  });

  it('renders page header', () => {
    render(
      <MemoryRouter>
        <Step1_LoadJobOffer />
      </MemoryRouter>
    );
    expect(screen.getByRole('heading', { name: 'Step 1: Load Job Offer' })).toBeInTheDocument();
    expect(screen.getByText('Start by loading the job offer you want to process.')).toBeInTheDocument();
  });

  it('renders all child components', () => {
    render(
      <MemoryRouter>
        <Step1_LoadJobOffer />
      </MemoryRouter>
    );
    expect(screen.getByTestId('profile-selector')).toBeInTheDocument();
    expect(screen.getByTestId('job-offer-loader')).toBeInTheDocument();
    expect(screen.getByTestId('url-fetcher')).toBeInTheDocument();
  });

  it('renders instructions section', () => {
    render(
      <MemoryRouter>
        <Step1_LoadJobOffer />
      </MemoryRouter>
    );
    expect(screen.getByText('How to load a job offer:')).toBeInTheDocument();
    expect(screen.getByText('Paste the job offer text directly into the text area')).toBeInTheDocument();
    expect(screen.getByText('Enter a URL to fetch the job offer from a webpage')).toBeInTheDocument();
    expect(screen.getByText('Upload a file (coming soon)')).toBeInTheDocument();
  });

  it('has proper container styling', () => {
    render(
      <MemoryRouter>
        <Step1_LoadJobOffer />
      </MemoryRouter>
    );
    const container = screen.getByTestId('layout').firstChild as HTMLElement;
    expect(container).toHaveClass('max-w-4xl', 'mx-auto');
  });

  it('has proper spacing between sections', () => {
    render(
      <MemoryRouter>
        <Step1_LoadJobOffer />
      </MemoryRouter>
    );
    const mainDiv = screen.getByTestId('layout').firstChild as HTMLElement;
    expect(mainDiv.firstChild).toHaveClass('space-y-6');
  });

  it('has correct heading hierarchy', () => {
    render(
      <MemoryRouter>
        <Step1_LoadJobOffer />
      </MemoryRouter>
    );
    const headings = screen.getAllByRole('heading');
    expect(headings).toHaveLength(2);
    expect(headings[0]).toHaveTextContent('Step 1: Load Job Offer');
    expect(headings[1]).toHaveTextContent('How to load a job offer:');
  });
});
