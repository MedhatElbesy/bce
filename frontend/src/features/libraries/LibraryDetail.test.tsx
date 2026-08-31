import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { QueryClientProvider } from '@tanstack/react-query';
import { createQueryClient } from '@/lib/query-client';
import { LibraryDetail } from './LibraryDetail';
import * as queries from './queries';

vi.mock('./queries');

describe('LibraryDetail', () => {
  const mockLibrary = {
    id: 'lib-1',
    name: 'Test Library',
    scope: 'Personal' as const,
    description: 'Test library description',
  };

  it('should render library name and description', () => {
    vi.spyOn(queries, 'useLibraryRootItems').mockReturnValue({
      data: [],
      isLoading: false,
      error: null,
    } as any);

    render(
      <QueryClientProvider client={createQueryClient()}>
        <LibraryDetail library={mockLibrary} canWrite={true} isOwner={true} />
      </QueryClientProvider>
    );

    expect(screen.getByText('Test Library')).toBeInTheDocument();
    expect(screen.getByText('Test library description')).toBeInTheDocument();
  });

  it('should show create item button when canWrite is true', () => {
    vi.spyOn(queries, 'useLibraryRootItems').mockReturnValue({
      data: [],
      isLoading: false,
      error: null,
    } as any);

    render(
      <QueryClientProvider client={createQueryClient()}>
        <LibraryDetail library={mockLibrary} canWrite={true} isOwner={true} />
      </QueryClientProvider>
    );

    expect(screen.getByRole('button', { name: /create item/i })).toBeInTheDocument();
  });

  it('should not show create item button when canWrite is false', () => {
    vi.spyOn(queries, 'useLibraryRootItems').mockReturnValue({
      data: [],
      isLoading: false,
      error: null,
    } as any);

    render(
      <QueryClientProvider client={createQueryClient()}>
        <LibraryDetail library={mockLibrary} canWrite={false} isOwner={false} />
      </QueryClientProvider>
    );

    expect(screen.queryByRole('button', { name: /create item/i })).not.toBeInTheDocument();
  });

  it('should display library scope', () => {
    vi.spyOn(queries, 'useLibraryRootItems').mockReturnValue({
      data: [],
      isLoading: false,
      error: null,
    } as any);

    render(
      <QueryClientProvider client={createQueryClient()}>
        <LibraryDetail library={mockLibrary} canWrite={true} isOwner={true} />
      </QueryClientProvider>
    );

    expect(screen.getByText('Personal')).toBeInTheDocument();
  });
});
