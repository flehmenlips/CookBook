// React Query hooks for tags
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { tagService } from '../database/tagService';

// Query keys
export const tagKeys = {
  all: ['tags'] as const,
  lists: () => [...tagKeys.all, 'list'] as const,
  popular: (limit: number) => [...tagKeys.all, 'popular', limit] as const,
};

/**
 * Hook to fetch all tags
 */
export function useTags() {
  return useQuery({
    queryKey: tagKeys.lists(),
    queryFn: () => tagService.getTags(),
  });
}

/**
 * Hook to fetch popular tags
 */
export function usePopularTags(limit = 10) {
  return useQuery({
    queryKey: tagKeys.popular(limit),
    queryFn: () => tagService.getPopularTags(limit),
  });
}

/**
 * Hook to create or get a tag
 */
export function useCreateTag() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (name: string) => tagService.getOrCreateTag(name),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: tagKeys.lists() });
    },
  });
}

/**
 * Hook to delete a tag
 */
export function useDeleteTag() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) => tagService.deleteTag(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: tagKeys.all });
    },
  });
}
