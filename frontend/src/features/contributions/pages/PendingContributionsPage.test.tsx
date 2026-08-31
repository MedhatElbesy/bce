import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { PendingContributionsPage } from './PendingContributionsPage';
import * as queries from '../queries';

vi.mock('../queries');
vi.mock('@/components/ui/use-toast', () => ({
  toast: vi.fn(),
}));

describe('PendingContributionsPage', () => {
  let queryClient: QueryClient;

  beforeEach(() => {
    queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  });

  it('renders heading', () => {
    vi.mocked(queries.usePendingContributions).mockReturnValue({
      data: [],
      isLoading: false,
    } as any);

    render(
      <QueryClientProvider client={queryClient}>
        <PendingContributionsPage />
      </QueryClientProvider>
    );

    expect(screen.getByText('Pending Contributions')).toBeInTheDocument();
  });

  it('renders loading state', () => {
    vi.mocked(queries.usePendingContributions).mockReturnValue({
      data: undefined,
      isLoading: true,
    } as any);

    render(
      <QueryClientProvider client={queryClient}>
        <PendingContributionsPage />
      </QueryClientProvider>
    );

    expect(screen.getByRole('status', { hidden: true })).toBeInTheDocument();
  });

  it('renders pending contributions with approve/reject buttons', () => {
    const mockContributions = [
      {
        id: '1',
        itemName: 'Test Flow',
        type: 'FLOW' as const,
        status: 'PENDING' as const,
        createdAt: '2026-01-01T00:00:00Z',
        pointsAwarded: false,
      },
    ];

    vi.mocked(queries.usePendingContributions).mockReturnValue({
      data: mockContributions,
      isLoading: false,
    } as any);

    render(
      <QueryClientProvider client={queryClient}>
        <PendingContributionsPage />
      </QueryClientProvider>
    );

    expect(screen.getByText('Test Flow')).toBeInTheDocument();
    expect(screen.getByText('FLOW')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /approve/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /reject/i })).toBeInTheDocument();
  });

  it('calls approve mutation when approve button clicked', async () => {
    const approveMock = vi.fn().mockResolvedValue({});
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

    vi.mocked(queries.usePendingContributions).mockReturnValue({
      data: mockContributions,
      isLoading: false,
    } as any);

    vi.mocked(queries.useApproveContributionMutation).mockReturnValue({
      mutateAsync: approveMock,
    } as any);

    render(
      <QueryClientProvider client={queryClient}>
        <PendingContributionsPage />
      </QueryClientProvider>
    );

    fireEvent.click(screen.getByRole('button', { name: /approve/i }));

    await waitFor(() => {
      expect(approveMock).toHaveBeenCalledWith('1');
    });
  });
});
