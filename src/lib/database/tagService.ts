// Tag API Service
import apiClient from './apiClient';
import type { DbTag, ApiResponse } from './types';

class TagService {
  private endpoint = '/tags';

  /**
   * Get all tags
   */
  async getTags(): Promise<ApiResponse<DbTag[]>> {
    return apiClient.get<ApiResponse<DbTag[]>>(this.endpoint);
  }

  /**
   * Get or create a tag by name
   */
  async getOrCreateTag(name: string): Promise<ApiResponse<DbTag>> {
    return apiClient.post<ApiResponse<DbTag>>(this.endpoint, { name });
  }

  /**
   * Delete a tag
   */
  async deleteTag(id: string): Promise<ApiResponse<{ deleted: boolean }>> {
    return apiClient.delete<ApiResponse<{ deleted: boolean }>>(`${this.endpoint}/${id}`);
  }

  /**
   * Get popular tags (most used)
   */
  async getPopularTags(limit = 10): Promise<ApiResponse<Array<DbTag & { count: number }>>> {
    return apiClient.get<ApiResponse<Array<DbTag & { count: number }>>>(`${this.endpoint}/popular`, { limit });
  }
}

export const tagService = new TagService();
export default tagService;
