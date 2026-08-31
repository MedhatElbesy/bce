import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { MyContributionsPage } from './MyContributionsPage';
import * as queries from '../queries';

vi.mock('../queries');

describe('MyContributionsPage', () => {
  let queryClient: QueryClient;

  beforeEach(() => {
    queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  });

  it('renders heading', () => {
    vi.mocked(queries.useMyContributions).mockReturnValue({
      data: [],
      isLoading: false,
    } as any);

    render(
      <QueryClientProvider client={queryClient}>
        <MyContributionsPage />
      </QueryClientProvider>
    );

    expect(screen.getByText('My Contributions')).toBeInTheDocument();
    expect(screen.getByText('Submit Contribution')).toBeInTheDocument();
  });

  it('renders loading state', () => {
    vi.mocked(queries.useMyContributions).mockReturnValue({
      data: undefined,
      isLoading: true,
    } as any);

    render(
      <QueryClientProvider client={queryClient}>
        <MyContributionsPage />
      </QueryClientProvider>
    );

    expect(screen.getByRole('status', { hidden: true })).toBeInTheDocument();
  });

  it('renders contributions list', () => {
    const mockContributions = [
      {
        id: '1',
        itemName: 'Test Feature',
        type: 'FEATURE' as const,
        status: 'PENDING' as const,
        createdAt: '2026-01-01T00:00:00Z',
        pointsAwarded: false,
      },
    ];

    vi.mocked(queries.useMyContributions).mockReturnValue({
      data: mockContributions,
      isLoading: false,
    } as any);

    render(
      <QueryClientProvider client={queryClient}>
        <MyContributionsPage />
      </QueryClientProvider>
    );

    expect(screen.getByText('Test Feature')).toBeInTheDocument();
    expect(screen.getByText('FEATURE')).toBeInTheDocument();
    expect(screen.getByText('PENDING')).toBeInTheDocument();
  });
});
