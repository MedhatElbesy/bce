import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { QueryClientProvider } from '@tanstack/react-query';
import { createMemoryRouter, RouterProvider } from 'react-router-dom';
import { createQueryClient } from '@/lib/query-client';
import { RequirementBuilderPage } from './RequirementBuilderPage';
import * as builderApi from '@/api/requirement-builder';
import * as libraryItemsApi from '@/api/library-items';

vi.mock('@/api/requirement-builder');
vi.mock('@/api/library-items');

describe('RequirementBuilderPage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  const mockBuilderContext = {
    requirement: {
      id: 'req-1',
      projectId: 'proj-1',
      title: 'Test Requirement',
      status: 'draft' as const,
      createdBy: 'user-1',
    },
    currentSnapshot: null,
    accessibleLibraries: [
      {
        id: 'lib-1',
        scope: 'SYSTEM' as const,
        name: 'System Library',
      },
    ],
  };

  const mockLibraryItems = [
    {
      id: 'item-1',
      libraryId: 'lib-1',
      type: 'Feature',
      name: 'User Registration',
    },
    {
      id: 'item-2',
      libraryId: 'lib-1',
      type: 'Template',
      name: 'Default Template',
    },
    {
      id: 'item-3',
      libraryId: 'lib-1',
      type: 'GenerationRule',
      name: 'Standard Rule',
    },
  ];

  it('should load and render builder context', async () => {
    vi.spyOn(builderApi, 'requirementBuilderApi', 'get').mockReturnValue({
      getContext: vi.fn().mockResolvedValue(mockBuilderContext),
    } as any);

    vi.spyOn(libraryItemsApi, 'libraryItemsApi', 'get').mockReturnValue({
      listRoots: vi.fn().mockResolvedValue(mockLibraryItems),
    } as any);

    const router = createMemoryRouter(
      [
        {
          path: '/builder',
          element: (
            <RequirementBuilderPage
              projectId="proj-1"
              requirementId="req-1"
              backTo="/requirements"
            />
          ),
        },
      ],
      { initialEntries: ['/builder'] },
    );

    render(
      <QueryClientProvider client={createQueryClient()}>
        <RouterProvider router={router} />
      </QueryClientProvider>,
    );

    await waitFor(() => {
      expect(screen.getByText('Requirement Builder')).toBeInTheDocument();
      expect(screen.getByText('Test Requirement')).toBeInTheDocument();
    });
  });


  it('should allow selecting library items', async () => {
    vi.spyOn(builderApi, 'requirementBuilderApi', 'get').mockReturnValue({
      getContext: vi.fn().mockResolvedValue(mockBuilderContext),
    } as any);

    vi.spyOn(libraryItemsApi, 'libraryItemsApi', 'get').mockReturnValue({
      listRoots: vi.fn().mockResolvedValue(mockLibraryItems),
    } as any);

    const router = createMemoryRouter(
      [
        {
          path: '/builder',
          element: (
            <RequirementBuilderPage
              projectId="proj-1"
              requirementId="req-1"
              backTo="/requirements"
            />
          ),
        },
      ],
      { initialEntries: ['/builder'] },
    );

    const { container } = render(
      <QueryClientProvider client={createQueryClient()}>
        <RouterProvider router={router} />
      </QueryClientProvider>,
    );

    await waitFor(() => {
      expect(screen.getByText('User Registration')).toBeInTheDocument();
    });

    const checkbox = container.querySelector('input[type="checkbox"]');
    if (checkbox) {
      fireEvent.click(checkbox);
      await waitFor(() => {
        expect((checkbox as HTMLInputElement).checked).toBe(true);
      });
    }
  });

  it('should render Save button (not Generate button)', async () => {
    vi.spyOn(builderApi, 'requirementBuilderApi', 'get').mockReturnValue({
      getContext: vi.fn().mockResolvedValue(mockBuilderContext),
    } as any);

    vi.spyOn(libraryItemsApi, 'libraryItemsApi', 'get').mockReturnValue({
      listRoots: vi.fn().mockResolvedValue(mockLibraryItems),
    } as any);

    const router = createMemoryRouter(
      [
        {
          path: '/builder',
          element: (
            <RequirementBuilderPage
              projectId="proj-1"
              requirementId="req-1"
              backTo="/requirements"
            />
          ),
        },
      ],
      { initialEntries: ['/builder'] },
    );

    render(
      <QueryClientProvider client={createQueryClient()}>
        <RouterProvider router={router} />
      </QueryClientProvider>,
    );

    await waitFor(() => {
      expect(screen.getByRole('button', { name: /save/i })).toBeInTheDocument();
      expect(screen.queryByRole('button', { name: /generate/i })).not.toBeInTheDocument();
    });
  });

  it('should render format selector for acceptance criteria format', async () => {
    vi.spyOn(builderApi, 'requirementBuilderApi', 'get').mockReturnValue({
      getContext: vi.fn().mockResolvedValue(mockBuilderContext),
    } as any);

    vi.spyOn(libraryItemsApi, 'libraryItemsApi', 'get').mockReturnValue({
      listRoots: vi.fn().mockResolvedValue(mockLibraryItems),
    } as any);

    const router = createMemoryRouter(
      [
        {
          path: '/builder',
          element: (
            <RequirementBuilderPage
              projectId="proj-1"
              requirementId="req-1"
              backTo="/requirements"
            />
          ),
        },
      ],
      { initialEntries: ['/builder'] },
    );

    render(
      <QueryClientProvider client={createQueryClient()}>
        <RouterProvider router={router} />
      </QueryClientProvider>,
    );

    await waitFor(() => {
      expect(screen.getByText('Acceptance Criteria Format')).toBeInTheDocument();
      expect(screen.getByText('Gherkin')).toBeInTheDocument();
      expect(screen.getByText('Bullet Points')).toBeInTheDocument();
    });
  });
});
