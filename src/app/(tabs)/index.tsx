import { useEffect, useState, useCallback } from 'react';
import {
  View,
  Text,
  ScrollView,
  Pressable,
  Image,
  TextInput,
  Dimensions,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import { Search, Plus, ChefHat, Clock, Users, Sparkles, ImageIcon } from 'lucide-react-native';
import Animated, {
  FadeInDown,
  FadeInRight,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  interpolate,
} from 'react-native-reanimated';
import * as Haptics from 'expo-haptics';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRecipeStore, sampleRecipes, Recipe } from '@/lib/recipeStore';
import { cn } from '@/lib/cn';

const { width } = Dimensions.get('window');
const CARD_WIDTH = width - 48;

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

function RecipeCard({ recipe, index, onPress }: { recipe: Recipe; index: number; onPress: () => void }) {
  const scale = useSharedValue(1);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  const handlePressIn = () => {
    scale.value = withSpring(0.97, { damping: 15 });
  };

  const handlePressOut = () => {
    scale.value = withSpring(1, { damping: 15 });
  };

  const difficultyColor = {
    Easy: '#4ade80',
    Medium: '#fbbf24',
    Hard: '#f87171',
  }[recipe.difficulty];

  return (
    <Animated.View entering={FadeInDown.delay(index * 100).springify()}>
      <AnimatedPressable
        onPress={() => {
          Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
          onPress();
        }}
        onPressIn={handlePressIn}
        onPressOut={handlePressOut}
        style={animatedStyle}
        className="mb-5"
      >
        <View className="rounded-3xl overflow-hidden bg-stone-100" style={{ width: CARD_WIDTH }}>
          <View className="relative">
            <Image
              source={{ uri: recipe.imageUrl }}
              className="w-full h-48"
              resizeMode="cover"
            />
            <LinearGradient
              colors={['transparent', 'rgba(0,0,0,0.7)']}
              style={{
                position: 'absolute',
                bottom: 0,
                left: 0,
                right: 0,
                height: 100,
              }}
            />
            {recipe.isAIGenerated && (
              <View className="absolute top-3 right-3 bg-amber-500/90 px-3 py-1.5 rounded-full flex-row items-center">
                <Sparkles size={12} color="#fff" />
                <Text className="text-white text-xs font-semibold ml-1">AI Generated</Text>
              </View>
            )}
            <View className="absolute bottom-3 left-4 right-4">
              <Text className="text-white text-xl font-bold" numberOfLines={1}>
                {recipe.title}
              </Text>
            </View>
          </View>

          <View className="p-4">
            <Text className="text-stone-600 text-sm mb-3" numberOfLines={2}>
              {recipe.description}
            </Text>

            <View className="flex-row items-center justify-between">
              <View className="flex-row items-center space-x-4">
                <View className="flex-row items-center">
                  <Clock size={14} color="#78716c" />
                  <Text className="text-stone-500 text-xs ml-1">
                    {recipe.prepTime} + {recipe.cookTime}
                  </Text>
                </View>
                <View className="flex-row items-center ml-3">
                  <Users size={14} color="#78716c" />
                  <Text className="text-stone-500 text-xs ml-1">{recipe.servings}</Text>
                </View>
              </View>

              <View
                className="px-2.5 py-1 rounded-full"
                style={{ backgroundColor: difficultyColor + '20' }}
              >
                <Text style={{ color: difficultyColor }} className="text-xs font-medium">
                  {recipe.difficulty}
                </Text>
              </View>
            </View>

            <View className="flex-row flex-wrap mt-3 gap-2">
              {recipe.tags.slice(0, 3).map((tag) => (
                <View key={tag} className="bg-stone-200 px-2.5 py-1 rounded-full">
                  <Text className="text-stone-600 text-xs">{tag}</Text>
                </View>
              ))}
            </View>
          </View>
        </View>
      </AnimatedPressable>
    </Animated.View>
  );
}

export default function RecipesScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const [searchQuery, setSearchQuery] = useState('');

  const recipes = useRecipeStore((s) => s.recipes);
  const addRecipe = useRecipeStore((s) => s.addRecipe);

  // Initialize with sample recipes if empty
  useEffect(() => {
    if (recipes.length === 0) {
      sampleRecipes.forEach((recipe) => addRecipe(recipe));
    }
  }, []);

  const filteredRecipes = recipes.filter((recipe) =>
    recipe.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
    recipe.tags.some((tag) => tag.toLowerCase().includes(searchQuery.toLowerCase()))
  );

  const handleRecipePress = useCallback((id: string) => {
    router.push(`/recipe/${id}`);
  }, [router]);

  return (
    <View className="flex-1 bg-stone-50">
      <LinearGradient
        colors={['#fef3c7', '#fef9ee', '#fafaf9']}
        style={{
          position: 'absolute',
          top: 0,
          left: 0,
          right: 0,
          height: 300,
        }}
      />

      <ScrollView
        className="flex-1"
        contentContainerStyle={{ paddingBottom: 100 }}
        showsVerticalScrollIndicator={false}
      >
        {/* Header */}
        <View style={{ paddingTop: insets.top + 16 }} className="px-6">
          <Animated.View entering={FadeInRight.delay(100)}>
            <View className="flex-row items-center mb-2">
              <ChefHat size={28} color="#b45309" />
              <Text className="text-amber-700 text-sm font-medium ml-2">My Kitchen</Text>
            </View>
            <Text className="text-4xl font-bold text-stone-800 tracking-tight">
              Recipes
            </Text>
            <Text className="text-stone-500 mt-1">
              {recipes.length} delicious recipes saved
            </Text>
          </Animated.View>

          {/* Search Bar */}
          <Animated.View
            entering={FadeInDown.delay(200)}
            className="mt-6 mb-6"
          >
            <View className="bg-white rounded-2xl flex-row items-center px-4 py-3 shadow-sm border border-stone-200">
              <Search size={20} color="#a8a29e" />
              <TextInput
                placeholder="Search recipes or tags..."
                placeholderTextColor="#a8a29e"
                value={searchQuery}
                onChangeText={setSearchQuery}
                className="flex-1 ml-3 text-stone-800 text-base"
              />
            </View>
          </Animated.View>

          {/* Quick Actions */}
          <Animated.View
            entering={FadeInDown.delay(300)}
            className="flex-row space-x-3 mb-4"
          >
            <Pressable
              onPress={() => {
                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
                router.push('/add-recipe');
              }}
              className="flex-1 bg-stone-800 rounded-2xl p-4 flex-row items-center justify-center active:opacity-80"
            >
              <Plus size={20} color="#fff" />
              <Text className="text-white font-semibold ml-2">Add Recipe</Text>
            </Pressable>

            <Pressable
              onPress={() => {
                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
                router.push('/ai-recipe');
              }}
              className="flex-1 rounded-2xl p-4 flex-row items-center justify-center active:opacity-80 ml-3"
              style={{ backgroundColor: '#b45309' }}
            >
              <Sparkles size={20} color="#fff" />
              <Text className="text-white font-semibold ml-2">AI Recipe</Text>
            </Pressable>
          </Animated.View>

          {/* Photo Library Link */}
          <Animated.View entering={FadeInDown.delay(350)} className="mb-6">
            <Pressable
              onPress={() => {
                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                router.push('/asset-library');
              }}
              className="bg-white rounded-2xl p-3 flex-row items-center border border-stone-200 active:opacity-80"
            >
              <View className="w-10 h-10 bg-blue-100 rounded-full items-center justify-center">
                <ImageIcon size={20} color="#2563eb" />
              </View>
              <View className="ml-3 flex-1">
                <Text className="text-stone-800 font-medium">Photo Library</Text>
                <Text className="text-stone-500 text-xs">Manage your recipe photos</Text>
              </View>
            </Pressable>
          </Animated.View>
        </View>

        {/* Recipe List */}
        <View className="px-6">
          {filteredRecipes.length === 0 ? (
            <Animated.View
              entering={FadeInDown}
              className="items-center py-16"
            >
              <ChefHat size={64} color="#d6d3d1" />
              <Text className="text-stone-400 text-lg mt-4">No recipes found</Text>
              <Text className="text-stone-400 text-sm mt-1">
                Try a different search or add a new recipe
              </Text>
            </Animated.View>
          ) : (
            filteredRecipes.map((recipe, index) => (
              <RecipeCard
                key={recipe.id}
                recipe={recipe}
                index={index}
                onPress={() => handleRecipePress(recipe.id)}
              />
            ))
          )}
        </View>
      </ScrollView>
    </View>
  );
}
