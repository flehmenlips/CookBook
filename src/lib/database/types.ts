// Database types matching PostgreSQL schema

export interface DbRecipe {
  id: string;
  title: string;
  description: string | null;
  prep_time: string | null;
  cook_time: string | null;
  servings: number;
  difficulty: 'Easy' | 'Medium' | 'Hard';
  image_url: string | null;
  is_ai_generated: boolean;
  created_at: string;
  updated_at: string;
  user_id: string | null;
}

export interface DbIngredient {
  id: string;
  recipe_id: string;
  content: string;
  sort_order: number;
  created_at: string;
}

export interface DbInstruction {
  id: string;
  recipe_id: string;
  content: string;
  step_number: number;
  created_at: string;
}

export interface DbTag {
  id: string;
  name: string;
  created_at: string;
}

export interface DbAsset {
  id: string;
  filename: string;
  original_uri: string | null;
  local_uri: string | null;
  storage_url: string | null;
  file_type: string;
  width: number | null;
  height: number | null;
  file_size: number | null;
  created_at: string;
  user_id: string | null;
}

// Composite types for API responses
export interface DbRecipeWithDetails extends DbRecipe {
  ingredients: string[];
  instructions: string[];
  tags: string[];
}

// Input types for creating/updating
export interface CreateRecipeInput {
  title: string;
  description?: string;
  prep_time?: string;
  cook_time?: string;
  servings?: number;
  difficulty?: 'Easy' | 'Medium' | 'Hard';
  image_url?: string;
  is_ai_generated?: boolean;
  ingredients: string[];
  instructions: string[];
  tags: string[];
  user_id?: string;
}

export interface UpdateRecipeInput {
  title?: string;
  description?: string;
  prep_time?: string;
  cook_time?: string;
  servings?: number;
  difficulty?: 'Easy' | 'Medium' | 'Hard';
  image_url?: string;
  ingredients?: string[];
  instructions?: string[];
  tags?: string[];
}

export interface CreateAssetInput {
  filename: string;
  original_uri?: string;
  local_uri?: string;
  storage_url?: string;
  file_type?: string;
  width?: number;
  height?: number;
  file_size?: number;
  tags?: string[];
  user_id?: string;
}

// API Response types
export interface ApiResponse<T> {
  data: T;
  error: string | null;
  success: boolean;
}

export interface PaginatedResponse<T> {
  data: T[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
  error: string | null;
  success: boolean;
}
