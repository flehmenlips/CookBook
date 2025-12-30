import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';
import NetInfo from '@react-native-community/netinfo';
import { recipeService } from './database/recipeService';
import type { CreateRecipeInput, UpdateRecipeInput, DbRecipeWithDetails } from './database/types';

export interface Recipe {
  id: string;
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
  createdAt: number;
  // Sync metadata
  _syncStatus?: 'synced' | 'pending_create' | 'pending_update' | 'pending_delete';
  _localId?: string; // For items created offline
  _lastSyncedAt?: number;
}

interface SyncOperation {
  id: string;
  type: 'create' | 'update' | 'delete';
  data?: Partial<Recipe>;
  timestamp: number;
}

interface RecipeSyncStore {
  recipes: Recipe[];
  pendingOperations: SyncOperation[];
  isOnline: boolean;
  isSyncing: boolean;
  lastSyncedAt: number | null;

  // Local operations
  addRecipe: (recipe: Recipe) => void;
  removeRecipe: (id: string) => void;
  updateRecipe: (id: string, updates: Partial<Recipe>) => void;
  getRecipe: (id: string) => Recipe | undefined;

  // Sync operations
  setOnlineStatus: (isOnline: boolean) => void;
  syncWithServer: () => Promise<void>;
  fetchFromServer: () => Promise<void>;
  pushToServer: () => Promise<void>;

  // Clear data
  clearAll: () => void;
}

// Convert DB format to local format
function dbToLocal(db: DbRecipeWithDetails): Recipe {
  return {
    id: db.id,
    title: db.title,
    description: db.description || '',
    prepTime: db.prep_time || '',
    cookTime: db.cook_time || '',
    servings: db.servings,
    difficulty: db.difficulty,
    ingredients: db.ingredients || [],
    instructions: db.instructions || [],
    imageUrl: db.image_url || '',
    tags: db.tags || [],
    isAIGenerated: db.is_ai_generated,
    createdAt: new Date(db.created_at).getTime(),
    _syncStatus: 'synced',
    _lastSyncedAt: Date.now(),
  };
}

// Convert local format to DB input format
function localToDbInput(recipe: Recipe): CreateRecipeInput {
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

export const useRecipeSyncStore = create<RecipeSyncStore>()(
  persist(
    (set, get) => ({
      recipes: [],
      pendingOperations: [],
      isOnline: true,
      isSyncing: false,
      lastSyncedAt: null,

      addRecipe: (recipe) => {
        const isOnline = get().isOnline;
        const newRecipe: Recipe = {
          ...recipe,
          _syncStatus: isOnline ? 'synced' : 'pending_create',
          _localId: recipe.id,
        };

        set((state) => {
          const newState: Partial<RecipeSyncStore> = {
            recipes: [newRecipe, ...state.recipes],
          };

          if (!isOnline) {
            newState.pendingOperations = [
              ...state.pendingOperations,
              {
                id: recipe.id,
                type: 'create',
                data: recipe,
                timestamp: Date.now(),
              },
            ];
          }

          return newState as RecipeSyncStore;
        });

        // If online, sync immediately
        if (isOnline) {
          get().pushToServer();
        }
      },

      removeRecipe: (id) => {
        const isOnline = get().isOnline;

        set((state) => {
          const recipe = state.recipes.find((r) => r.id === id);
          if (!recipe) return state;

          const newState: Partial<RecipeSyncStore> = {
            recipes: state.recipes.filter((r) => r.id !== id),
          };

          // Only add to pending if it was previously synced
          if (!isOnline && recipe._syncStatus === 'synced') {
            newState.pendingOperations = [
              ...state.pendingOperations,
              {
                id,
                type: 'delete',
                timestamp: Date.now(),
              },
            ];
          } else if (!isOnline) {
            // Remove any pending create/update for this item
            newState.pendingOperations = state.pendingOperations.filter(
              (op) => op.id !== id
            );
          }

          return newState as RecipeSyncStore;
        });

        if (isOnline) {
          recipeService.deleteRecipe(id).catch(console.error);
        }
      },

      updateRecipe: (id, updates) => {
        const isOnline = get().isOnline;

        set((state) => {
          const recipeIndex = state.recipes.findIndex((r) => r.id === id);
          if (recipeIndex === -1) return state;

          const updatedRecipes = [...state.recipes];
          updatedRecipes[recipeIndex] = {
            ...updatedRecipes[recipeIndex],
            ...updates,
            _syncStatus: isOnline ? 'synced' : 'pending_update',
          };

          const newState: Partial<RecipeSyncStore> = {
            recipes: updatedRecipes,
          };

          if (!isOnline) {
            // Check if there's already a pending operation for this id
            const existingOpIndex = state.pendingOperations.findIndex(
              (op) => op.id === id
            );

            if (existingOpIndex >= 0) {
              const existingOp = state.pendingOperations[existingOpIndex];
              if (existingOp.type === 'create') {
                // Merge updates into the create operation
                const updatedOps = [...state.pendingOperations];
                updatedOps[existingOpIndex] = {
                  ...existingOp,
                  data: { ...existingOp.data, ...updates },
                };
                newState.pendingOperations = updatedOps;
              } else {
                // Replace the update operation
                const updatedOps = [...state.pendingOperations];
                updatedOps[existingOpIndex] = {
                  id,
                  type: 'update',
                  data: updates,
                  timestamp: Date.now(),
                };
                newState.pendingOperations = updatedOps;
              }
            } else {
              newState.pendingOperations = [
                ...state.pendingOperations,
                {
                  id,
                  type: 'update',
                  data: updates,
                  timestamp: Date.now(),
                },
              ];
            }
          }

          return newState as RecipeSyncStore;
        });

        if (isOnline) {
          recipeService.updateRecipe(id, localToDbInput(updates as Recipe) as UpdateRecipeInput).catch(console.error);
        }
      },

      getRecipe: (id) => get().recipes.find((r) => r.id === id),

      setOnlineStatus: (isOnline) => {
        set({ isOnline });
        if (isOnline) {
          get().syncWithServer();
        }
      },

      syncWithServer: async () => {
        const { isSyncing, isOnline } = get();
        if (isSyncing || !isOnline) return;

        set({ isSyncing: true });

        try {
          // First push pending changes
          await get().pushToServer();
          // Then fetch latest from server
          await get().fetchFromServer();

          set({ lastSyncedAt: Date.now() });
        } catch (error) {
          console.error('Sync failed:', error);
        } finally {
          set({ isSyncing: false });
        }
      },

      fetchFromServer: async () => {
        try {
          const response = await recipeService.getRecipes({ pageSize: 1000 });
          if (response.success && response.data) {
            const serverRecipes = response.data.map(dbToLocal);

            set((state) => {
              // Merge server recipes with pending local changes
              const pendingIds = new Set(
                state.pendingOperations
                  .filter((op) => op.type === 'create')
                  .map((op) => op.id)
              );

              const localPendingRecipes = state.recipes.filter(
                (r) => pendingIds.has(r.id) || r._syncStatus === 'pending_create'
              );

              return {
                recipes: [...localPendingRecipes, ...serverRecipes],
              };
            });
          }
        } catch (error) {
          console.error('Failed to fetch recipes:', error);
        }
      },

      pushToServer: async () => {
        const { pendingOperations } = get();
        if (pendingOperations.length === 0) return;

        const completedOps: string[] = [];

        for (const op of pendingOperations) {
          try {
            switch (op.type) {
              case 'create':
                if (op.data) {
                  const response = await recipeService.createRecipe(
                    localToDbInput(op.data as Recipe)
                  );
                  if (response.success && response.data) {
                    // Update local ID with server ID
                    set((state) => ({
                      recipes: state.recipes.map((r) =>
                        r.id === op.id || r._localId === op.id
                          ? { ...r, id: response.data.id, _syncStatus: 'synced' as const }
                          : r
                      ),
                    }));
                  }
                }
                break;

              case 'update':
                if (op.data) {
                  await recipeService.updateRecipe(
                    op.id,
                    localToDbInput(op.data as Recipe) as UpdateRecipeInput
                  );
                  set((state) => ({
                    recipes: state.recipes.map((r) =>
                      r.id === op.id ? { ...r, _syncStatus: 'synced' as const } : r
                    ),
                  }));
                }
                break;

              case 'delete':
                await recipeService.deleteRecipe(op.id);
                break;
            }
            completedOps.push(op.id);
          } catch (error) {
            console.error(`Failed to sync operation ${op.type} for ${op.id}:`, error);
          }
        }

        // Remove completed operations
        set((state) => ({
          pendingOperations: state.pendingOperations.filter(
            (op) => !completedOps.includes(op.id)
          ),
        }));
      },

      clearAll: () => {
        set({
          recipes: [],
          pendingOperations: [],
          lastSyncedAt: null,
        });
      },
    }),
    {
      name: 'recipe-sync-storage',
      storage: createJSONStorage(() => AsyncStorage),
    }
  )
);

// Network status listener
let unsubscribeNetInfo: (() => void) | null = null;

export function initNetworkListener() {
  if (unsubscribeNetInfo) return;

  unsubscribeNetInfo = NetInfo.addEventListener((state) => {
    useRecipeSyncStore.getState().setOnlineStatus(state.isConnected ?? false);
  });
}

export function cleanupNetworkListener() {
  if (unsubscribeNetInfo) {
    unsubscribeNetInfo();
    unsubscribeNetInfo = null;
  }
}

// Sample recipes for initialization
export const sampleRecipes: Recipe[] = [
  {
    id: 'sample-1',
    title: 'Classic Margherita Pizza',
    description: 'A timeless Italian favorite with fresh tomatoes, mozzarella, and basil on a crispy thin crust.',
    prepTime: '20 min',
    cookTime: '15 min',
    servings: 4,
    difficulty: 'Medium',
    ingredients: [
      '2 1/4 cups all-purpose flour',
      '1 tsp instant yeast',
      '1 tsp salt',
      '1 cup warm water',
      '2 tbsp olive oil',
      '1 cup San Marzano tomatoes, crushed',
      '8 oz fresh mozzarella',
      'Fresh basil leaves',
      'Salt and pepper to taste'
    ],
    instructions: [
      'Mix flour, yeast, and salt in a large bowl.',
      'Add warm water and olive oil, knead for 8-10 minutes until smooth.',
      'Let dough rise for 1 hour until doubled in size.',
      'Preheat oven to 475°F (245°C) with pizza stone if available.',
      'Stretch dough into a 12-inch circle on floured surface.',
      'Spread crushed tomatoes evenly, leaving a border for the crust.',
      'Tear mozzarella and distribute over pizza.',
      'Bake for 12-15 minutes until crust is golden and cheese is bubbly.',
      'Top with fresh basil and a drizzle of olive oil before serving.'
    ],
    imageUrl: 'https://images.unsplash.com/photo-1604068549290-dea0e4a305ca?w=800',
    tags: ['Italian', 'Pizza', 'Vegetarian'],
    isAIGenerated: false,
    createdAt: Date.now() - 86400000,
    _syncStatus: 'synced',
  },
  {
    id: 'sample-2',
    title: 'Thai Green Curry',
    description: 'Aromatic and creamy coconut curry with tender vegetables and fragrant Thai basil.',
    prepTime: '15 min',
    cookTime: '25 min',
    servings: 4,
    difficulty: 'Easy',
    ingredients: [
      '2 tbsp green curry paste',
      '1 can (400ml) coconut milk',
      '1 lb chicken breast, sliced',
      '1 cup bamboo shoots',
      '1 red bell pepper, sliced',
      '1 cup Thai eggplant',
      '2 tbsp fish sauce',
      '1 tbsp palm sugar',
      'Thai basil leaves',
      '2 kaffir lime leaves'
    ],
    instructions: [
      'Heat 1/4 cup coconut milk in a wok until oil separates.',
      'Add curry paste and fry until fragrant, about 2 minutes.',
      'Add chicken and stir-fry until sealed.',
      'Pour in remaining coconut milk and bring to simmer.',
      'Add vegetables and cook for 10-12 minutes.',
      'Season with fish sauce and palm sugar.',
      'Add kaffir lime leaves and Thai basil before serving.',
      'Serve hot over jasmine rice.'
    ],
    imageUrl: 'https://images.unsplash.com/photo-1455619452474-d2be8b1e70cd?w=800',
    tags: ['Thai', 'Curry', 'Spicy'],
    isAIGenerated: false,
    createdAt: Date.now() - 172800000,
    _syncStatus: 'synced',
  },
];
