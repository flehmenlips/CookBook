import { useState, useMemo } from 'react';
import {
  View,
  Text,
  ScrollView,
  Image,
  Pressable,
  Alert,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useLocalSearchParams, useRouter, Stack } from 'expo-router';
import {
  ArrowLeft,
  Clock,
  Users,
  ChefHat,
  Trash2,
  Sparkles,
  Check,
  Scale,
  Pencil,
  RotateCcw,
} from 'lucide-react-native';
import Animated, {
  FadeInDown,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated';
import * as Haptics from 'expo-haptics';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRecipeStore } from '@/lib/recipeStore';
import { scaleIngredients, scaleServings } from '@/lib/recipeScaling';
import ScalingModal from '@/components/ScalingModal';

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

export default function RecipeDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const [completedSteps, setCompletedSteps] = useState<number[]>([]);
  const [showScalingModal, setShowScalingModal] = useState(false);
  const [currentMultiplier, setCurrentMultiplier] = useState(1);

  const recipe = useRecipeStore((s) => s.getRecipe(id ?? ''));
  const removeRecipe = useRecipeStore((s) => s.removeRecipe);
  const updateRecipe = useRecipeStore((s) => s.updateRecipe);

  // Calculate scaled values
  const scaledIngredients = useMemo(() => {
    if (!recipe) return [];
    return scaleIngredients(recipe.ingredients, currentMultiplier);
  }, [recipe, currentMultiplier]);

  const scaledServings = useMemo(() => {
    if (!recipe) return 0;
    return scaleServings(recipe.servings, currentMultiplier);
  }, [recipe, currentMultiplier]);

  const isScaled = currentMultiplier !== 1;

  const toggleStep = (index: number) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setCompletedSteps((prev) =>
      prev.includes(index)
        ? prev.filter((i) => i !== index)
        : [...prev, index]
    );
  };

  const handleDelete = () => {
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
    Alert.alert(
      'Delete Recipe',
      'Are you sure you want to delete this recipe? This cannot be undone.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: () => {
            removeRecipe(id ?? '');
            router.back();
          },
        },
      ]
    );
  };

  const handleEdit = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    router.push(`/edit-recipe/${id}`);
  };

  const handleApplyScale = (multiplier: number, saveAsDefault: boolean) => {
    if (saveAsDefault && recipe && id) {
      // Save the scaled version as the new default
      const scaledIngs = scaleIngredients(recipe.ingredients, multiplier);
      const scaledServs = scaleServings(recipe.servings, multiplier);
      updateRecipe(id, {
        ingredients: scaledIngs,
        servings: scaledServs,
      });
      setCurrentMultiplier(1); // Reset multiplier since we saved
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    } else {
      // Just apply temporarily
      setCurrentMultiplier(multiplier);
    }
  };

  const handleResetScale = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setCurrentMultiplier(1);
  };

  const formatMultiplier = (mult: number): string => {
    if (mult === 1) return '1×';
    if (mult === 0.25) return '¼×';
    if (mult === 0.5) return '½×';
    if (Math.abs(mult - 1/3) < 0.01) return '⅓×';
    if (Math.abs(mult - 2/3) < 0.01) return '⅔×';
    if (mult === 0.75) return '¾×';
    if (mult === Math.floor(mult)) return `${mult}×`;
    return `${mult.toFixed(2)}×`;
  };

  if (!recipe) {
    return (
      <View className="flex-1 bg-stone-50 items-center justify-center">
        <Text className="text-stone-400">Recipe not found</Text>
      </View>
    );
  }

  const difficultyColor = {
    Easy: '#4ade80',
    Medium: '#fbbf24',
    Hard: '#f87171',
  }[recipe.difficulty];

  return (
    <>
      <Stack.Screen options={{ headerShown: false }} />
      <View className="flex-1 bg-stone-50">
        <ScrollView
          className="flex-1"
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{ paddingBottom: 40 }}
        >
          {/* Hero Image */}
          <View className="relative">
            <Image
              source={{ uri: recipe.imageUrl }}
              className="w-full h-80"
              resizeMode="cover"
            />
            <LinearGradient
              colors={['rgba(0,0,0,0.5)', 'transparent', 'transparent', 'rgba(0,0,0,0.7)']}
              style={{
                position: 'absolute',
                top: 0,
                left: 0,
                right: 0,
                bottom: 0,
              }}
            />

            {/* Top Navigation */}
            <View
              style={{ top: insets.top + 8 }}
              className="absolute left-4 right-4 flex-row items-center justify-between"
            >
              <Pressable
                onPress={() => {
                  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                  router.back();
                }}
                className="w-10 h-10 bg-black/30 rounded-full items-center justify-center active:opacity-70"
              >
                <ArrowLeft size={22} color="#fff" />
              </Pressable>

              <View className="flex-row space-x-2">
                <Pressable
                  onPress={handleEdit}
                  className="w-10 h-10 bg-black/30 rounded-full items-center justify-center active:opacity-70"
                >
                  <Pencil size={18} color="#fff" />
                </Pressable>
                <Pressable
                  onPress={handleDelete}
                  className="w-10 h-10 bg-black/30 rounded-full items-center justify-center active:opacity-70 ml-2"
                >
                  <Trash2 size={18} color="#fff" />
                </Pressable>
              </View>
            </View>

            {/* Title Overlay */}
            <View className="absolute bottom-0 left-0 right-0 p-6">
              {recipe.isAIGenerated && (
                <View className="flex-row items-center mb-2">
                  <Sparkles size={14} color="#fbbf24" />
                  <Text className="text-amber-400 text-xs font-medium ml-1">
                    AI Generated Recipe
                  </Text>
                </View>
              )}
              <Text className="text-white text-3xl font-bold">{recipe.title}</Text>
            </View>
          </View>

          {/* Content */}
          <View className="px-6 pt-6">
            {/* Description */}
            <Animated.View entering={FadeInDown.delay(100)}>
              <Text className="text-stone-600 text-base leading-relaxed">
                {recipe.description}
              </Text>
            </Animated.View>

            {/* Stats */}
            <Animated.View
              entering={FadeInDown.delay(200)}
              className="flex-row mt-6 bg-white rounded-2xl p-4 border border-stone-200"
            >
              <View className="flex-1 items-center border-r border-stone-200">
                <Clock size={20} color="#b45309" />
                <Text className="text-stone-500 text-xs mt-1">Prep</Text>
                <Text className="text-stone-800 font-semibold">{recipe.prepTime}</Text>
              </View>
              <View className="flex-1 items-center border-r border-stone-200">
                <Clock size={20} color="#b45309" />
                <Text className="text-stone-500 text-xs mt-1">Cook</Text>
                <Text className="text-stone-800 font-semibold">{recipe.cookTime}</Text>
              </View>
              <View className="flex-1 items-center border-r border-stone-200">
                <Users size={20} color={isScaled ? '#b45309' : '#78716c'} />
                <Text className="text-stone-500 text-xs mt-1">Servings</Text>
                <Text
                  className="font-semibold"
                  style={{ color: isScaled ? '#b45309' : '#1c1917' }}
                >
                  {scaledServings}
                </Text>
              </View>
              <View className="flex-1 items-center">
                <ChefHat size={20} color={difficultyColor} />
                <Text className="text-stone-500 text-xs mt-1">Level</Text>
                <Text style={{ color: difficultyColor }} className="font-semibold">
                  {recipe.difficulty}
                </Text>
              </View>
            </Animated.View>

            {/* Scale Indicator & Button */}
            <Animated.View
              entering={FadeInDown.delay(250)}
              className="flex-row mt-4 space-x-3"
            >
              <Pressable
                onPress={() => {
                  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                  setShowScalingModal(true);
                }}
                className="flex-1 bg-amber-100 rounded-xl p-3 flex-row items-center justify-center active:opacity-80"
              >
                <Scale size={18} color="#b45309" />
                <Text className="text-amber-800 font-semibold ml-2">
                  Scale Recipe
                </Text>
                {isScaled && (
                  <View className="bg-amber-600 px-2 py-0.5 rounded-full ml-2">
                    <Text className="text-white text-xs font-bold">
                      {formatMultiplier(currentMultiplier)}
                    </Text>
                  </View>
                )}
              </Pressable>

              {isScaled && (
                <Pressable
                  onPress={handleResetScale}
                  className="bg-stone-200 rounded-xl p-3 items-center justify-center active:opacity-80 ml-3"
                >
                  <RotateCcw size={18} color="#44403c" />
                </Pressable>
              )}
            </Animated.View>

            {/* Tags */}
            <Animated.View
              entering={FadeInDown.delay(300)}
              className="flex-row flex-wrap mt-4 gap-2"
            >
              {recipe.tags.map((tag) => (
                <View key={tag} className="bg-amber-100 px-3 py-1.5 rounded-full">
                  <Text className="text-amber-800 text-sm">{tag}</Text>
                </View>
              ))}
            </Animated.View>

            {/* Ingredients */}
            <Animated.View entering={FadeInDown.delay(400)} className="mt-8">
              <View className="flex-row items-center justify-between mb-4">
                <Text className="text-2xl font-bold text-stone-800">
                  Ingredients
                </Text>
                {isScaled && (
                  <View className="bg-amber-500 px-2.5 py-1 rounded-full">
                    <Text className="text-white text-xs font-semibold">
                      Scaled {formatMultiplier(currentMultiplier)}
                    </Text>
                  </View>
                )}
              </View>
              <View className="bg-white rounded-2xl p-4 border border-stone-200">
                {scaledIngredients.map((ingredient, index) => (
                  <View
                    key={index}
                    className={`flex-row items-center py-3 ${
                      index < scaledIngredients.length - 1
                        ? 'border-b border-stone-100'
                        : ''
                    }`}
                  >
                    <View
                      className="w-2 h-2 rounded-full mr-3"
                      style={{ backgroundColor: isScaled ? '#b45309' : '#f59e0b' }}
                    />
                    <Text
                      className="flex-1"
                      style={{ color: isScaled ? '#b45309' : '#44403c' }}
                    >
                      {ingredient}
                    </Text>
                  </View>
                ))}
              </View>
            </Animated.View>

            {/* Instructions */}
            <Animated.View entering={FadeInDown.delay(500)} className="mt-8">
              <Text className="text-2xl font-bold text-stone-800 mb-4">
                Instructions
              </Text>
              <View className="space-y-3">
                {recipe.instructions.map((instruction, index) => {
                  const isCompleted = completedSteps.includes(index);
                  return (
                    <Pressable
                      key={index}
                      onPress={() => toggleStep(index)}
                      className={`flex-row bg-white rounded-2xl p-4 border ${
                        isCompleted ? 'border-green-300 bg-green-50' : 'border-stone-200'
                      } active:opacity-80 mt-3`}
                    >
                      <View
                        className={`w-8 h-8 rounded-full items-center justify-center mr-3 ${
                          isCompleted ? 'bg-green-500' : 'bg-amber-100'
                        }`}
                      >
                        {isCompleted ? (
                          <Check size={16} color="#fff" />
                        ) : (
                          <Text className="text-amber-800 font-semibold">
                            {index + 1}
                          </Text>
                        )}
                      </View>
                      <Text
                        className={`flex-1 leading-relaxed ${
                          isCompleted
                            ? 'text-green-700 line-through'
                            : 'text-stone-700'
                        }`}
                      >
                        {instruction}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            </Animated.View>
          </View>
        </ScrollView>

        {/* Scaling Modal */}
        <ScalingModal
          visible={showScalingModal}
          onClose={() => setShowScalingModal(false)}
          ingredients={recipe.ingredients}
          currentMultiplier={currentMultiplier}
          onApplyScale={handleApplyScale}
        />
      </View>
    </>
  );
}
