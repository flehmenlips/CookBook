# Recipe Database App

A beautiful recipe management app that lets you save, organize, and discover new recipes with AI-powered suggestions.

## Features

- **Recipe Collection**: Browse all your saved recipes with beautiful card layouts
- **Search**: Find recipes by name or tags
- **Add Recipes Manually**: Create your own recipes with ingredients, instructions, timing, and more
- **AI Recipe Generation**: Describe what you want to cook and let AI create a complete recipe
- **Recipe Details**: View full recipes with tap-to-complete instruction steps
- **Full CRUD**: Create, read, update, and delete recipes
- **Recipe Scaling**: Scale recipes up or down by multipliers (2x, 3x, 4x, 1/2x, 1/3x, 1/4x, or custom)
- **Scale by Ingredient**: Scale based on a target quantity of any ingredient
- **Temporary vs Permanent Scaling**: Apply scaling temporarily while cooking, or save as the new default
- **Photo Upload**: Take photos with camera or import from device library
- **Photo Library**: Browse and manage all your saved recipe photos in one place

## Screens

1. **Home (Recipes List)**: Main screen showing all your recipes with search and quick action buttons
2. **Recipe Detail**: Full recipe view with ingredients, instructions, scaling, and cooking info
3. **Add Recipe**: Manual recipe entry form with photo upload
4. **Edit Recipe**: Update existing recipe details including photos
5. **AI Recipe**: Generate new recipes using GPT-5.2
6. **Photo Library**: Browse, import, and manage your recipe photos

## Photo Management

The app includes a local photo library that allows you to:
- **Take Photos**: Use your device camera to capture recipe photos
- **Import from Library**: Select photos from your device's photo library
- **Photo Browser**: View all saved photos in a grid layout with storage info
- **Multi-select**: Select and delete multiple photos at once
- **Reuse Photos**: Previously saved photos can be quickly selected for new recipes

## Scaling Feature

The recipe scaling feature allows you to:
- **Multiply recipes**: Double (2x), triple (3x), or quadruple (4x) all ingredient quantities
- **Divide recipes**: Cut recipes in half (1/2x), thirds (1/3x), or quarters (1/4x)
- **Custom multiplier**: Enter any multiplier value
- **Scale by ingredient**: Select an ingredient and specify a target quantity to automatically calculate the right multiplier
- **Apply temporarily**: View scaled ingredients while cooking without changing the original recipe
- **Save as default**: Permanently update the recipe with the scaled quantities

## Tech Stack

- Expo SDK 53 with React Native
- Expo Router for navigation
- Zustand for state management (with AsyncStorage persistence)
- React Query for async operations
- NativeWind (TailwindCSS) for styling
- React Native Reanimated for animations
- Expo ImagePicker for camera and photo library access
- Expo FileSystem for local asset storage
- GPT-5.2 API for AI recipe generation

## Data Model

Each recipe includes:
- Title and description
- Prep time, cook time, servings
- Difficulty level (Easy, Medium, Hard)
- Ingredients list (with smart quantity parsing for scaling)
- Step-by-step instructions
- Tags for categorization
- Photo (local or URL)
- AI-generated indicator
