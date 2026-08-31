import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { SubmitContributionDialog } from './SubmitContributionDialog';
import * as libraryQueries from '@/features/libraries/queries';

vi.mock('../queries');
vi.mock('@/features/libraries/queries');
vi.mock('@/components/ui/use-toast', () => ({
  toast: vi.fn(),
}));

describe('SubmitContributionDialog', () => {
  let queryClient: QueryClient;

  beforeEach(() => {
    queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  });

  it('renders dialog title', () => {
    vi.mocked(libraryQueries.useAccessibleLibraries).mockReturnValue({
      data: [],
      isLoading: false,
    } as any);

    vi.mocked(libraryQueries.useLibraryRootItems).mockReturnValue({
      data: [],
      isLoading: false,
    } as any);

    render(
      <QueryClientProvider client={queryClient}>
        <SubmitContributionDialog open={true} onOpenChange={vi.fn()} />
      </QueryClientProvider>
    );

    expect(screen.getByText('Submit Contribution')).toBeInTheDocument();
  });

  it('does not render when closed', () => {
    vi.mocked(libraryQueries.useAccessibleLibraries).mockReturnValue({
      data: [],
      isLoading: false,
    } as any);

    vi.mocked(libraryQueries.useLibraryRootItems).mockReturnValue({
      data: [],
      isLoading: false,
    } as any);

    const { container } = render(
      <QueryClientProvider client={queryClient}>
        <SubmitContributionDialog open={false} onOpenChange={vi.fn()} />
      </QueryClientProvider>
    );

    expect(container.querySelector('[role="dialog"]')).not.toBeInTheDocument();
  });

  it('renders library select when open', () => {
    vi.mocked(libraryQueries.useAccessibleLibraries).mockReturnValue({
      data: [
        { id: '1', name: 'Personal Library', scope: 'PERSONAL' },
        { id: '2', name: 'Company Library', scope: 'COMPANY' },
      ],
      isLoading: false,
    } as any);

    render(
      <QueryClientProvider client={queryClient}>
        <SubmitContributionDialog open={true} onOpenChange={vi.fn()} />
      </QueryClientProvider>
    );

    expect(screen.getByLabelText('Library')).toBeInTheDocument();
  });

  it('filters to only FEATURE and FLOW types', async () => {
    vi.mocked(libraryQueries.useAccessibleLibraries).mockReturnValue({
      data: [{ id: '1', name: 'Library', scope: 'PERSONAL' }],
      isLoading: false,
    } as any);

    vi.mocked(libraryQueries.useLibraryRootItems).mockReturnValue({
      data: [
        { id: 'feat1', name: 'Feature Item', type: 'FEATURE' },
        { id: 'flow1', name: 'Flow Item', type: 'FLOW' },
        { id: 'tmpl1', name: 'Template Item', type: 'TEMPLATE' },
      ],
      isLoading: false,
    } as any);

    render(
      <QueryClientProvider client={queryClient}>
        <SubmitContributionDialog open={true} onOpenChange={vi.fn()} />
      </QueryClientProvider>
    );

    const librarySelect = screen.getByLabelText('Library');
    fireEvent.change(librarySelect, { target: { value: '1' } });

    await waitFor(() => {
      expect(screen.getByText('Feature Item (FEATURE)')).toBeInTheDocument();
      expect(screen.getByText('Flow Item (FLOW)')).toBeInTheDocument();
      expect(screen.queryByText('Template Item')).not.toBeInTheDocument();
    });
  });
});
