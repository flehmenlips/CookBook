import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';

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
}

interface RecipeStore {
  recipes: Recipe[];
  addRecipe: (recipe: Recipe) => void;
  removeRecipe: (id: string) => void;
  updateRecipe: (id: string, updates: Partial<Recipe>) => void;
  getRecipe: (id: string) => Recipe | undefined;
}

export const useRecipeStore = create<RecipeStore>()(
  persist(
    (set, get) => ({
      recipes: [],
      addRecipe: (recipe) => set((state) => ({
        recipes: [recipe, ...state.recipes]
      })),
      removeRecipe: (id) => set((state) => ({
        recipes: state.recipes.filter((r) => r.id !== id)
      })),
      updateRecipe: (id, updates) => set((state) => ({
        recipes: state.recipes.map((r) =>
          r.id === id ? { ...r, ...updates } : r
        )
      })),
      getRecipe: (id) => get().recipes.find((r) => r.id === id),
    }),
    {
      name: 'recipe-storage',
      storage: createJSONStorage(() => AsyncStorage),
    }
  )
);

// Sample recipes to start with
export const sampleRecipes: Recipe[] = [
  {
    id: '1',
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
  },
  {
    id: '2',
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
  },
];
