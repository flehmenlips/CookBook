import { useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  TextInput,
  Pressable,
  KeyboardAvoidingView,
  Platform,
  ActivityIndicator,
  Image,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter, Stack } from 'expo-router';
import {
  ArrowLeft,
  Sparkles,
  ChefHat,
  Wand2,
  Check,
  RefreshCw,
  Save,
  Clock,
  Users,
} from 'lucide-react-native';
import Animated, {
  FadeInDown,
  FadeIn,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming,
  withSequence,
  Easing,
} from 'react-native-reanimated';
import * as Haptics from 'expo-haptics';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useMutation } from '@tanstack/react-query';
import { useRecipeStore, Recipe } from '@/lib/recipeStore';

const foodImages = [
  'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=800',
  'https://images.unsplash.com/photo-1567620905732-2d1ec7ab7445?w=800',
  'https://images.unsplash.com/photo-1565299624946-b28f40a0ae38?w=800',
  'https://images.unsplash.com/photo-1540189549336-e6e99c3679fe?w=800',
  'https://images.unsplash.com/photo-1476224203421-9ac39bcb3327?w=800',
  'https://images.unsplash.com/photo-1504674900247-0877df9cc836?w=800',
  'https://images.unsplash.com/photo-1512621776951-a57141f2eefd?w=800',
  'https://images.unsplash.com/photo-1473093295043-cdd812d0e601?w=800',
];

const suggestionPrompts = [
  'A quick weeknight pasta dish',
  'Healthy breakfast bowl',
  'Cozy soup for cold days',
  'Easy chicken dinner',
  'Vegetarian comfort food',
  'Asian-inspired stir fry',
];

interface GeneratedRecipe {
  title: string;
  description: string;
  prepTime: string;
  cookTime: string;
  servings: number;
  difficulty: 'Easy' | 'Medium' | 'Hard';
  ingredients: string[];
  instructions: string[];
  tags: string[];
}

async function generateRecipe(prompt: string): Promise<GeneratedRecipe> {
  const systemPrompt = `You are a professional chef and recipe creator. Generate a detailed, delicious recipe based on the user's request.
Respond ONLY with a valid JSON object in this exact format (no markdown, no code blocks, just pure JSON):
{
  "title": "Recipe Name",
  "description": "A brief 1-2 sentence description",
  "prepTime": "X min",
  "cookTime": "X min",
  "servings": 4,
  "difficulty": "Easy" or "Medium" or "Hard",
  "ingredients": ["ingredient 1 with measurement", "ingredient 2 with measurement", ...],
  "instructions": ["Step 1 instruction", "Step 2 instruction", ...],
  "tags": ["Tag1", "Tag2", "Tag3"]
}
Make the recipe practical, delicious, and include 6-10 ingredients and 5-8 clear instruction steps.`;

  const response = await fetch('https://api.openai.com/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Authorization': 'Bearer ' + process.env.EXPO_PUBLIC_VIBECODE_OPENAI_API_KEY,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      model: 'gpt-5.2',
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: `Create a recipe for: ${prompt}` },
      ],
      max_completion_tokens: 1500,
      temperature: 1,
    }),
  });

  if (!response.ok) {
    const errorData = await response.text();
    console.log('OpenAI API error:', errorData);
    throw new Error('Failed to generate recipe');
  }

  const data = await response.json();
  const content = data.choices[0]?.message?.content;

  if (!content) {
    throw new Error('No content in response');
  }

  try {
    // Clean up the response - remove any markdown code blocks if present
    let cleanContent = content.trim();
    if (cleanContent.startsWith('```json')) {
      cleanContent = cleanContent.slice(7);
    }
    if (cleanContent.startsWith('```')) {
      cleanContent = cleanContent.slice(3);
    }
    if (cleanContent.endsWith('```')) {
      cleanContent = cleanContent.slice(0, -3);
    }

    const recipe = JSON.parse(cleanContent.trim());
    return recipe;
  } catch (e) {
    console.log('Failed to parse recipe JSON:', content);
    throw new Error('Failed to parse recipe');
  }
}

function LoadingAnimation() {
  const rotation = useSharedValue(0);

  rotation.value = withRepeat(
    withTiming(360, { duration: 2000, easing: Easing.linear }),
    -1,
    false
  );

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ rotate: `${rotation.value}deg` }],
  }));

  return (
    <Animated.View style={animatedStyle}>
      <Sparkles size={40} color="#b45309" />
    </Animated.View>
  );
}

export default function AIRecipeScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const addRecipe = useRecipeStore((s) => s.addRecipe);

  const [prompt, setPrompt] = useState('');
  const [generatedRecipe, setGeneratedRecipe] = useState<GeneratedRecipe | null>(null);

  const generateMutation = useMutation({
    mutationFn: generateRecipe,
    onSuccess: (data) => {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      setGeneratedRecipe(data);
    },
    onError: (error) => {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      console.log('Error generating recipe:', error);
    },
  });

  const handleGenerate = () => {
    if (!prompt.trim()) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
      return;
    }
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    setGeneratedRecipe(null);
    generateMutation.mutate(prompt);
  };

  const handleSave = () => {
    if (!generatedRecipe) return;

    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);

    const newRecipe: Recipe = {
      id: Date.now().toString(),
      title: generatedRecipe.title,
      description: generatedRecipe.description,
      prepTime: generatedRecipe.prepTime,
      cookTime: generatedRecipe.cookTime,
      servings: generatedRecipe.servings,
      difficulty: generatedRecipe.difficulty,
      ingredients: generatedRecipe.ingredients,
      instructions: generatedRecipe.instructions,
      imageUrl: foodImages[Math.floor(Math.random() * foodImages.length)],
      tags: generatedRecipe.tags,
      isAIGenerated: true,
      createdAt: Date.now(),
    };

    addRecipe(newRecipe);
    router.back();
  };

  const handleRegenerate = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    setGeneratedRecipe(null);
    generateMutation.mutate(prompt);
  };

  const selectSuggestion = (suggestion: string) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setPrompt(suggestion);
  };

  const difficultyColor = generatedRecipe
    ? {
        Easy: '#4ade80',
        Medium: '#fbbf24',
        Hard: '#f87171',
      }[generatedRecipe.difficulty]
    : '#fbbf24';

  return (
    <>
      <Stack.Screen options={{ headerShown: false }} />
      <View className="flex-1 bg-stone-50">
        <LinearGradient
          colors={['#fef3c7', '#fef9ee', '#fafaf9']}
          style={{
            position: 'absolute',
            top: 0,
            left: 0,
            right: 0,
            height: 250,
          }}
        />

        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          className="flex-1"
        >
          <ScrollView
            className="flex-1"
            contentContainerStyle={{ paddingBottom: 40 }}
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
          >
            {/* Header */}
            <View
              style={{ paddingTop: insets.top + 8 }}
              className="px-6 flex-row items-center mb-6"
            >
              <Pressable
                onPress={() => {
                  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                  router.back();
                }}
                className="w-10 h-10 bg-white rounded-full items-center justify-center shadow-sm active:opacity-70"
              >
                <ArrowLeft size={22} color="#44403c" />
              </Pressable>
              <View className="flex-1 items-center">
                <View className="flex-row items-center">
                  <Sparkles size={22} color="#b45309" />
                  <Text className="text-xl font-bold text-stone-800 ml-2">
                    AI Recipe
                  </Text>
                </View>
              </View>
              <View className="w-10" />
            </View>

            <View className="px-6">
              {/* Intro */}
              <Animated.View entering={FadeInDown.delay(100)} className="mb-6">
                <Text className="text-stone-600 text-center">
                  Describe what you'd like to cook and let AI create a perfect recipe for you.
                </Text>
              </Animated.View>

              {/* Prompt Input */}
              <Animated.View entering={FadeInDown.delay(200)} className="mb-4">
                <View className="bg-white rounded-2xl border border-stone-200 p-4">
                  <TextInput
                    value={prompt}
                    onChangeText={setPrompt}
                    placeholder="e.g., A spicy Korean fried chicken recipe..."
                    placeholderTextColor="#a8a29e"
                    multiline
                    numberOfLines={3}
                    className="text-stone-800 text-base min-h-[80px]"
                    textAlignVertical="top"
                  />
                </View>
              </Animated.View>

              {/* Suggestions */}
              <Animated.View entering={FadeInDown.delay(300)}>
                <Text className="text-sm text-stone-500 mb-2">Try one of these:</Text>
                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  style={{ flexGrow: 0 }}
                >
                  <View className="flex-row gap-2">
                    {suggestionPrompts.map((suggestion) => (
                      <Pressable
                        key={suggestion}
                        onPress={() => selectSuggestion(suggestion)}
                        className="bg-amber-50 border border-amber-200 px-3 py-2 rounded-full active:opacity-70"
                      >
                        <Text className="text-amber-800 text-sm">{suggestion}</Text>
                      </Pressable>
                    ))}
                  </View>
                </ScrollView>
              </Animated.View>

              {/* Generate Button */}
              <Animated.View entering={FadeInDown.delay(400)} className="mt-6">
                <Pressable
                  onPress={handleGenerate}
                  disabled={generateMutation.isPending}
                  className="py-4 rounded-2xl flex-row items-center justify-center active:opacity-80"
                  style={{ backgroundColor: generateMutation.isPending ? '#d6d3d1' : '#b45309' }}
                >
                  {generateMutation.isPending ? (
                    <ActivityIndicator color="#fff" />
                  ) : (
                    <>
                      <Wand2 size={20} color="#fff" />
                      <Text className="text-white font-bold text-lg ml-2">
                        Generate Recipe
                      </Text>
                    </>
                  )}
                </Pressable>
              </Animated.View>

              {/* Loading State */}
              {generateMutation.isPending && (
                <Animated.View
                  entering={FadeIn}
                  className="items-center py-12"
                >
                  <LoadingAnimation />
                  <Text className="text-stone-500 mt-4 text-center">
                    Creating your perfect recipe...
                  </Text>
                  <Text className="text-stone-400 text-sm mt-1">
                    This may take a few seconds
                  </Text>
                </Animated.View>
              )}

              {/* Error State */}
              {generateMutation.isError && !generateMutation.isPending && (
                <Animated.View
                  entering={FadeInDown}
                  className="items-center py-8 bg-red-50 rounded-2xl mt-6"
                >
                  <Text className="text-red-600 font-medium">
                    Oops! Something went wrong.
                  </Text>
                  <Text className="text-red-500 text-sm mt-1">
                    Please try again.
                  </Text>
                </Animated.View>
              )}

              {/* Generated Recipe Preview */}
              {generatedRecipe && !generateMutation.isPending && (
                <Animated.View entering={FadeInDown} className="mt-8">
                  <View className="bg-white rounded-3xl border border-stone-200 overflow-hidden">
                    {/* Recipe Image Placeholder */}
                    <View className="relative">
                      <Image
                        source={{
                          uri: foodImages[Math.floor(Math.random() * foodImages.length)],
                        }}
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
                      <View className="absolute top-3 right-3 bg-amber-500/90 px-3 py-1.5 rounded-full flex-row items-center">
                        <Sparkles size={12} color="#fff" />
                        <Text className="text-white text-xs font-semibold ml-1">
                          AI Generated
                        </Text>
                      </View>
                      <View className="absolute bottom-3 left-4 right-4">
                        <Text className="text-white text-2xl font-bold">
                          {generatedRecipe.title}
                        </Text>
                      </View>
                    </View>

                    <View className="p-5">
                      <Text className="text-stone-600 mb-4">
                        {generatedRecipe.description}
                      </Text>

                      {/* Stats */}
                      <View className="flex-row bg-stone-50 rounded-xl p-3 mb-4">
                        <View className="flex-1 items-center">
                          <Clock size={16} color="#b45309" />
                          <Text className="text-stone-500 text-xs mt-1">Prep</Text>
                          <Text className="text-stone-800 font-semibold text-sm">
                            {generatedRecipe.prepTime}
                          </Text>
                        </View>
                        <View className="flex-1 items-center">
                          <Clock size={16} color="#b45309" />
                          <Text className="text-stone-500 text-xs mt-1">Cook</Text>
                          <Text className="text-stone-800 font-semibold text-sm">
                            {generatedRecipe.cookTime}
                          </Text>
                        </View>
                        <View className="flex-1 items-center">
                          <Users size={16} color="#b45309" />
                          <Text className="text-stone-500 text-xs mt-1">Serves</Text>
                          <Text className="text-stone-800 font-semibold text-sm">
                            {generatedRecipe.servings}
                          </Text>
                        </View>
                        <View className="flex-1 items-center">
                          <ChefHat size={16} color={difficultyColor} />
                          <Text className="text-stone-500 text-xs mt-1">Level</Text>
                          <Text
                            className="font-semibold text-sm"
                            style={{ color: difficultyColor }}
                          >
                            {generatedRecipe.difficulty}
                          </Text>
                        </View>
                      </View>

                      {/* Tags */}
                      <View className="flex-row flex-wrap gap-2 mb-4">
                        {generatedRecipe.tags.map((tag) => (
                          <View
                            key={tag}
                            className="bg-amber-100 px-2.5 py-1 rounded-full"
                          >
                            <Text className="text-amber-800 text-xs">{tag}</Text>
                          </View>
                        ))}
                      </View>

                      {/* Ingredients Preview */}
                      <Text className="text-lg font-bold text-stone-800 mb-2">
                        Ingredients
                      </Text>
                      <View className="mb-4">
                        {generatedRecipe.ingredients.slice(0, 5).map((ing, i) => (
                          <View key={i} className="flex-row items-center py-1.5">
                            <View className="w-1.5 h-1.5 rounded-full bg-amber-500 mr-2" />
                            <Text className="text-stone-600 text-sm">{ing}</Text>
                          </View>
                        ))}
                        {generatedRecipe.ingredients.length > 5 && (
                          <Text className="text-stone-400 text-sm mt-1">
                            +{generatedRecipe.ingredients.length - 5} more...
                          </Text>
                        )}
                      </View>

                      {/* Instructions Preview */}
                      <Text className="text-lg font-bold text-stone-800 mb-2">
                        Instructions
                      </Text>
                      <View>
                        {generatedRecipe.instructions.slice(0, 3).map((inst, i) => (
                          <View key={i} className="flex-row py-1.5">
                            <View className="w-5 h-5 rounded-full bg-amber-100 items-center justify-center mr-2">
                              <Text className="text-amber-800 text-xs font-semibold">
                                {i + 1}
                              </Text>
                            </View>
                            <Text
                              className="text-stone-600 text-sm flex-1"
                              numberOfLines={2}
                            >
                              {inst}
                            </Text>
                          </View>
                        ))}
                        {generatedRecipe.instructions.length > 3 && (
                          <Text className="text-stone-400 text-sm mt-1">
                            +{generatedRecipe.instructions.length - 3} more steps...
                          </Text>
                        )}
                      </View>
                    </View>
                  </View>

                  {/* Action Buttons */}
                  <View className="flex-row mt-4 space-x-3">
                    <Pressable
                      onPress={handleRegenerate}
                      className="flex-1 py-4 rounded-2xl flex-row items-center justify-center bg-stone-200 active:opacity-80"
                    >
                      <RefreshCw size={18} color="#44403c" />
                      <Text className="text-stone-800 font-semibold ml-2">
                        Regenerate
                      </Text>
                    </Pressable>

                    <Pressable
                      onPress={handleSave}
                      className="flex-1 py-4 rounded-2xl flex-row items-center justify-center active:opacity-80 ml-3"
                      style={{ backgroundColor: '#16a34a' }}
                    >
                      <Check size={18} color="#fff" />
                      <Text className="text-white font-semibold ml-2">
                        Save Recipe
                      </Text>
                    </Pressable>
                  </View>
                </Animated.View>
              )}
            </View>
          </ScrollView>
        </KeyboardAvoidingView>
      </View>
    </>
  );
}
