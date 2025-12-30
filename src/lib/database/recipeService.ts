// Recipe API Service
import apiClient from './apiClient';
import type {
  DbRecipeWithDetails,
  CreateRecipeInput,
  UpdateRecipeInput,
  ApiResponse,
  PaginatedResponse,
} from './types';

export interface RecipeFilters {
  search?: string;
  tags?: string[];
  difficulty?: 'Easy' | 'Medium' | 'Hard';
  isAiGenerated?: boolean;
}

export interface RecipeQueryParams extends RecipeFilters {
  page?: number;
  pageSize?: number;
  sortBy?: 'created_at' | 'title' | 'updated_at';
  sortOrder?: 'asc' | 'desc';
}

class RecipeService {
  private endpoint = '/recipes';

  /**
   * Get all recipes with optional filtering and pagination
   */
  async getRecipes(params: RecipeQueryParams = {}): Promise<PaginatedResponse<DbRecipeWithDetails>> {
    const queryParams: Record<string, string | number> = {};

    if (params.page) queryParams.page = params.page;
    if (params.pageSize) queryParams.pageSize = params.pageSize;
    if (params.search) queryParams.search = params.search;
    if (params.difficulty) queryParams.difficulty = params.difficulty;
    if (params.sortBy) queryParams.sortBy = params.sortBy;
    if (params.sortOrder) queryParams.sortOrder = params.sortOrder;
    if (params.isAiGenerated !== undefined) queryParams.isAiGenerated = String(params.isAiGenerated);
    if (params.tags && params.tags.length > 0) queryParams.tags = params.tags.join(',');

    return apiClient.get<PaginatedResponse<DbRecipeWithDetails>>(this.endpoint, queryParams);
  }

  /**
   * Get a single recipe by ID
   */
  async getRecipe(id: string): Promise<ApiResponse<DbRecipeWithDetails>> {
    return apiClient.get<ApiResponse<DbRecipeWithDetails>>(`${this.endpoint}/${id}`);
  }

  /**
   * Create a new recipe
   */
  async createRecipe(input: CreateRecipeInput): Promise<ApiResponse<DbRecipeWithDetails>> {
    return apiClient.post<ApiResponse<DbRecipeWithDetails>>(this.endpoint, input);
  }

  /**
   * Update an existing recipe
   */
  async updateRecipe(id: string, input: UpdateRecipeInput): Promise<ApiResponse<DbRecipeWithDetails>> {
    return apiClient.patch<ApiResponse<DbRecipeWithDetails>>(`${this.endpoint}/${id}`, input);
  }

  /**
   * Delete a recipe
   */
  async deleteRecipe(id: string): Promise<ApiResponse<{ deleted: boolean }>> {
    return apiClient.delete<ApiResponse<{ deleted: boolean }>>(`${this.endpoint}/${id}`);
  }

  /**
   * Search recipes by text
   */
  async searchRecipes(query: string, limit = 20): Promise<PaginatedResponse<DbRecipeWithDetails>> {
    return this.getRecipes({ search: query, pageSize: limit });
  }

  /**
   * Get recipes by tag
   */
  async getRecipesByTag(tag: string): Promise<PaginatedResponse<DbRecipeWithDetails>> {
    return this.getRecipes({ tags: [tag] });
  }

  /**
   * Get AI-generated recipes
   */
  async getAiGeneratedRecipes(): Promise<PaginatedResponse<DbRecipeWithDetails>> {
    return this.getRecipes({ isAiGenerated: true });
  }
}

export const recipeService = new RecipeService();
export default recipeService;
