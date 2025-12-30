// React Query hooks for assets
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { assetService, AssetQueryParams } from '../database/assetService';
import type { CreateAssetInput, DbAsset } from '../database/types';

// Query keys
export const assetKeys = {
  all: ['assets'] as const,
  lists: () => [...assetKeys.all, 'list'] as const,
  list: (params: AssetQueryParams) => [...assetKeys.lists(), params] as const,
  details: () => [...assetKeys.all, 'detail'] as const,
  detail: (id: string) => [...assetKeys.details(), id] as const,
  stats: () => [...assetKeys.all, 'stats'] as const,
};

/**
 * Hook to fetch paginated assets
 */
export function useAssets(params: AssetQueryParams = {}) {
  return useQuery({
    queryKey: assetKeys.list(params),
    queryFn: () => assetService.getAssets(params),
  });
}

/**
 * Hook to fetch a single asset
 */
export function useAsset(id: string) {
  return useQuery({
    queryKey: assetKeys.detail(id),
    queryFn: () => assetService.getAsset(id),
    enabled: !!id,
  });
}

/**
 * Hook to get storage stats
 */
export function useAssetStats() {
  return useQuery({
    queryKey: assetKeys.stats(),
    queryFn: () => assetService.getStorageStats(),
  });
}

/**
 * Hook to create an asset record
 */
export function useCreateAsset() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (input: CreateAssetInput) => assetService.createAsset(input),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: assetKeys.lists() });
      queryClient.invalidateQueries({ queryKey: assetKeys.stats() });
    },
  });
}

/**
 * Hook to upload an asset file
 */
export function useUploadAsset() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      file,
      metadata,
    }: {
      file: { uri: string; name: string; type: string };
      metadata: Omit<CreateAssetInput, 'filename'>;
    }) => assetService.uploadAsset(file, metadata),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: assetKeys.lists() });
      queryClient.invalidateQueries({ queryKey: assetKeys.stats() });
    },
  });
}

/**
 * Hook to delete an asset
 */
export function useDeleteAsset() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) => assetService.deleteAsset(id),
    onSuccess: (_, id) => {
      queryClient.removeQueries({ queryKey: assetKeys.detail(id) });
      queryClient.invalidateQueries({ queryKey: assetKeys.lists() });
      queryClient.invalidateQueries({ queryKey: assetKeys.stats() });
    },
  });
}

/**
 * Hook to delete multiple assets
 */
export function useDeleteAssets() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (ids: string[]) => {
      const results = await Promise.all(ids.map((id) => assetService.deleteAsset(id)));
      return results;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: assetKeys.lists() });
      queryClient.invalidateQueries({ queryKey: assetKeys.stats() });
    },
  });
}

// Helper to convert DB asset to local Asset format
export function dbAssetToLocal(dbAsset: DbAsset) {
  return {
    id: dbAsset.id,
    uri: dbAsset.original_uri || dbAsset.storage_url || '',
    localUri: dbAsset.local_uri || dbAsset.storage_url || '',
    filename: dbAsset.filename,
    type: dbAsset.file_type as 'image' | 'video',
    width: dbAsset.width || 0,
    height: dbAsset.height || 0,
    fileSize: dbAsset.file_size || undefined,
    createdAt: new Date(dbAsset.created_at).getTime(),
    tags: [], // Tags would need to be loaded separately or joined
  };
}
