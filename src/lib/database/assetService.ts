// Asset API Service
import apiClient from './apiClient';
import type {
  DbAsset,
  CreateAssetInput,
  ApiResponse,
  PaginatedResponse,
} from './types';

export interface AssetQueryParams {
  page?: number;
  pageSize?: number;
  tags?: string[];
  fileType?: string;
  sortBy?: 'created_at' | 'filename' | 'file_size';
  sortOrder?: 'asc' | 'desc';
}

class AssetService {
  private endpoint = '/assets';

  /**
   * Get all assets with optional filtering and pagination
   */
  async getAssets(params: AssetQueryParams = {}): Promise<PaginatedResponse<DbAsset>> {
    const queryParams: Record<string, string | number> = {};

    if (params.page) queryParams.page = params.page;
    if (params.pageSize) queryParams.pageSize = params.pageSize;
    if (params.fileType) queryParams.fileType = params.fileType;
    if (params.sortBy) queryParams.sortBy = params.sortBy;
    if (params.sortOrder) queryParams.sortOrder = params.sortOrder;
    if (params.tags && params.tags.length > 0) queryParams.tags = params.tags.join(',');

    return apiClient.get<PaginatedResponse<DbAsset>>(this.endpoint, queryParams);
  }

  /**
   * Get a single asset by ID
   */
  async getAsset(id: string): Promise<ApiResponse<DbAsset>> {
    return apiClient.get<ApiResponse<DbAsset>>(`${this.endpoint}/${id}`);
  }

  /**
   * Create a new asset record
   */
  async createAsset(input: CreateAssetInput): Promise<ApiResponse<DbAsset>> {
    return apiClient.post<ApiResponse<DbAsset>>(this.endpoint, input);
  }

  /**
   * Update asset metadata
   */
  async updateAsset(id: string, input: Partial<CreateAssetInput>): Promise<ApiResponse<DbAsset>> {
    return apiClient.patch<ApiResponse<DbAsset>>(`${this.endpoint}/${id}`, input);
  }

  /**
   * Delete an asset
   */
  async deleteAsset(id: string): Promise<ApiResponse<{ deleted: boolean }>> {
    return apiClient.delete<ApiResponse<{ deleted: boolean }>>(`${this.endpoint}/${id}`);
  }

  /**
   * Upload a file and create asset record
   * This would typically upload to cloud storage and return the URL
   */
  async uploadAsset(
    file: { uri: string; name: string; type: string },
    metadata: Omit<CreateAssetInput, 'filename'>
  ): Promise<ApiResponse<DbAsset>> {
    // For file uploads, we need to use FormData
    const formData = new FormData();
    formData.append('file', {
      uri: file.uri,
      name: file.name,
      type: file.type,
    } as unknown as Blob);

    // Add metadata fields
    Object.entries(metadata).forEach(([key, value]) => {
      if (value !== undefined) {
        formData.append(key, typeof value === 'object' ? JSON.stringify(value) : String(value));
      }
    });

    const response = await fetch(`${process.env.EXPO_PUBLIC_API_URL}/assets/upload`, {
      method: 'POST',
      body: formData,
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });

    if (!response.ok) {
      const error = await response.json().catch(() => ({}));
      throw new Error(error.message || 'Upload failed');
    }

    return response.json();
  }

  /**
   * Get total storage used
   */
  async getStorageStats(): Promise<ApiResponse<{ totalSize: number; count: number }>> {
    return apiClient.get<ApiResponse<{ totalSize: number; count: number }>>(`${this.endpoint}/stats`);
  }
}

export const assetService = new AssetService();
export default assetService;
