import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { contributionsApi } from '@/api/contributions';
import type { SubmitContributionPayload } from '@/api/contributions';

export const contributionKeys = {
  all: () => ['contributions'] as const,
  myContributions: () => ['contributions', 'my'] as const,
  pending: () => ['contributions', 'pending'] as const,
  one: (id: string) => ['contributions', id] as const,
};

export function useMyContributions() {
  return useQuery({
    queryKey: contributionKeys.myContributions(),
    queryFn: () => contributionsApi.listMyContributions(),
    staleTime: 2 * 60 * 1000,
    gcTime: 5 * 60 * 1000,
  });
}

export function usePendingContributions() {
  return useQuery({
    queryKey: contributionKeys.pending(),
    queryFn: () => contributionsApi.listPending(),
    staleTime: 1 * 60 * 1000,
    gcTime: 5 * 60 * 1000,
  });
}

export function useContribution(id: string) {
  return useQuery({
    queryKey: contributionKeys.one(id),
    queryFn: () => contributionsApi.getOne(id),
    staleTime: 5 * 60 * 1000,
    gcTime: 10 * 60 * 1000,
  });
}

export function useSubmitContributionMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: SubmitContributionPayload) =>
      contributionsApi.submit(payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: contributionKeys.myContributions() });
    },
  });
}

export function useApproveContributionMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) => contributionsApi.approve(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: contributionKeys.pending() });
      queryClient.invalidateQueries({ queryKey: contributionKeys.myContributions() });
    },
  });
}

export function useRejectContributionMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) => contributionsApi.reject(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: contributionKeys.pending() });
      queryClient.invalidateQueries({ queryKey: contributionKeys.myContributions() });
    },
  });
}
