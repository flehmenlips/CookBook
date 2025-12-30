// React Query hooks for recipes
import { useQuery, useMutation, useQueryClient, useInfiniteQuery } from '@tanstack/react-query';
import { recipeService, RecipeQueryParams } from '../database/recipeService';
import type { CreateRecipeInput, UpdateRecipeInput, DbRecipeWithDetails } from '../database/types';

// Query keys
export const recipeKeys = {
  all: ['recipes'] as const,
  lists: () => [...recipeKeys.all, 'list'] as const,
  list: (params: RecipeQueryParams) => [...recipeKeys.lists(), params] as const,
  details: () => [...recipeKeys.all, 'detail'] as const,
  detail: (id: string) => [...recipeKeys.details(), id] as const,
  search: (query: string) => [...recipeKeys.all, 'search', query] as const,
  byTag: (tag: string) => [...recipeKeys.all, 'tag', tag] as const,
};

/**
 * Hook to fetch paginated recipes
 */
export function useRecipes(params: RecipeQueryParams = {}) {
  return useQuery({
    queryKey: recipeKeys.list(params),
    queryFn: () => recipeService.getRecipes(params),
  });
}

/**
 * Hook for infinite scrolling recipes list
 */
export function useInfiniteRecipes(params: Omit<RecipeQueryParams, 'page'> = {}) {
  return useInfiniteQuery({
    queryKey: recipeKeys.list({ ...params, page: 'infinite' as unknown as number }),
    queryFn: ({ pageParam = 1 }) =>
      recipeService.getRecipes({ ...params, page: pageParam }),
    getNextPageParam: (lastPage) => {
      if (lastPage.page < lastPage.totalPages) {
        return lastPage.page + 1;
      }
      return undefined;
    },
    initialPageParam: 1,
  });
}

/**
 * Hook to fetch a single recipe
 */
export function useRecipe(id: string) {
  return useQuery({
    queryKey: recipeKeys.detail(id),
    queryFn: () => recipeService.getRecipe(id),
    enabled: !!id,
  });
}

/**
 * Hook to search recipes
 */
export function useRecipeSearch(query: string, enabled = true) {
  return useQuery({
    queryKey: recipeKeys.search(query),
    queryFn: () => recipeService.searchRecipes(query),
    enabled: enabled && query.length > 0,
  });
}

/**
 * Hook to create a recipe
 */
export function useCreateRecipe() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (input: CreateRecipeInput) => recipeService.createRecipe(input),
    onSuccess: () => {
      // Invalidate all recipe lists
      queryClient.invalidateQueries({ queryKey: recipeKeys.lists() });
    },
  });
}

/**
 * Hook to update a recipe
 */
export function useUpdateRecipe() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, input }: { id: string; input: UpdateRecipeInput }) =>
      recipeService.updateRecipe(id, input),
    onSuccess: (data, variables) => {
      // Update the cache for this specific recipe
      queryClient.setQueryData(recipeKeys.detail(variables.id), data);
      // Invalidate lists to refetch
      queryClient.invalidateQueries({ queryKey: recipeKeys.lists() });
    },
  });
}

/**
 * Hook to delete a recipe
 */
export function useDeleteRecipe() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) => recipeService.deleteRecipe(id),
    onSuccess: (_, id) => {
      // Remove from cache
      queryClient.removeQueries({ queryKey: recipeKeys.detail(id) });
      // Invalidate lists
      queryClient.invalidateQueries({ queryKey: recipeKeys.lists() });
    },
  });
}

/**
 * Hook to prefetch a recipe (for optimistic navigation)
 */
export function usePrefetchRecipe() {
  const queryClient = useQueryClient();

  return (id: string) => {
    queryClient.prefetchQuery({
      queryKey: recipeKeys.detail(id),
      queryFn: () => recipeService.getRecipe(id),
    });
  };
}

// Helper to convert DB recipe to local Recipe format
export function dbRecipeToLocal(dbRecipe: DbRecipeWithDetails) {
  return {
    id: dbRecipe.id,
    title: dbRecipe.title,
    description: dbRecipe.description || '',
    prepTime: dbRecipe.prep_time || '',
    cookTime: dbRecipe.cook_time || '',
    servings: dbRecipe.servings,
    difficulty: dbRecipe.difficulty,
    ingredients: dbRecipe.ingredients || [],
    instructions: dbRecipe.instructions || [],
    imageUrl: dbRecipe.image_url || '',
    tags: dbRecipe.tags || [],
    isAIGenerated: dbRecipe.is_ai_generated,
    createdAt: new Date(dbRecipe.created_at).getTime(),
  };
}

// Helper to convert local Recipe to DB input format
export function localRecipeToDbInput(recipe: {
  title: string;
  description: string;
  prepTime: string;
  cookTime: string;
  servings: number;
  difficulty: 'Easy' | 'Medium' | 'Hard';
  ingredients: string[];
  instructions: string[];
  imageUrl: string;
  tags: string[];
  isAIGenerated: boolean;
}): CreateRecipeInput {
  return {
    title: recipe.title,
    description: recipe.description,
    prep_time: recipe.prepTime,
    cook_time: recipe.cookTime,
    servings: recipe.servings,
    difficulty: recipe.difficulty,
    ingredients: recipe.ingredients,
    instructions: recipe.instructions,
    image_url: recipe.imageUrl,
    tags: recipe.tags,
    is_ai_generated: recipe.isAIGenerated,
  };
}
