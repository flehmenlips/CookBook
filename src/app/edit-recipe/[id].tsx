import { useState, useEffect } from 'react';
import {
  View,
  Text,
  ScrollView,
  TextInput,
  Pressable,
  KeyboardAvoidingView,
  Platform,
  Image,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter, useLocalSearchParams, Stack } from 'expo-router';
import {
  ArrowLeft,
  Plus,
  X,
  Clock,
  Users,
  ChefHat,
  Camera,
  Save,
} from 'lucide-react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import * as Haptics from 'expo-haptics';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRecipeStore, Recipe } from '@/lib/recipeStore';
import { cn } from '@/lib/cn';
import ImagePickerModal from '@/components/ImagePickerModal';

type Difficulty = 'Easy' | 'Medium' | 'Hard';

const difficultyOptions: Difficulty[] = ['Easy', 'Medium', 'Hard'];

export default function EditRecipeScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const insets = useSafeAreaInsets();

  const recipe = useRecipeStore((s) => s.getRecipe(id ?? ''));
  const updateRecipe = useRecipeStore((s) => s.updateRecipe);

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [prepTime, setPrepTime] = useState('');
  const [cookTime, setCookTime] = useState('');
  const [servings, setServings] = useState('4');
  const [difficulty, setDifficulty] = useState<Difficulty>('Medium');
  const [imageUrl, setImageUrl] = useState('');
  const [ingredients, setIngredients] = useState<string[]>(['']);
  const [instructions, setInstructions] = useState<string[]>(['']);
  const [tagInput, setTagInput] = useState('');
  const [tags, setTags] = useState<string[]>([]);
  const [showImagePicker, setShowImagePicker] = useState(false);

  // Load recipe data on mount
  useEffect(() => {
    if (recipe) {
      setTitle(recipe.title);
      setDescription(recipe.description);
      setPrepTime(recipe.prepTime);
      setCookTime(recipe.cookTime);
      setServings(recipe.servings.toString());
      setDifficulty(recipe.difficulty);
      setImageUrl(recipe.imageUrl);
      setIngredients(recipe.ingredients.length > 0 ? recipe.ingredients : ['']);
      setInstructions(recipe.instructions.length > 0 ? recipe.instructions : ['']);
      setTags(recipe.tags);
    }
  }, [recipe]);

  const addIngredient = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setIngredients([...ingredients, '']);
  };

  const updateIngredient = (index: number, value: string) => {
    const updated = [...ingredients];
    updated[index] = value;
    setIngredients(updated);
  };

  const removeIngredient = (index: number) => {
    if (ingredients.length > 1) {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      setIngredients(ingredients.filter((_, i) => i !== index));
    }
  };

  const addInstruction = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setInstructions([...instructions, '']);
  };

  const updateInstruction = (index: number, value: string) => {
    const updated = [...instructions];
    updated[index] = value;
    setInstructions(updated);
  };

  const removeInstruction = (index: number) => {
    if (instructions.length > 1) {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      setInstructions(instructions.filter((_, i) => i !== index));
    }
  };

  const addTag = () => {
    if (tagInput.trim() && !tags.includes(tagInput.trim())) {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      setTags([...tags, tagInput.trim()]);
      setTagInput('');
    }
  };

  const removeTag = (tag: string) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setTags(tags.filter((t) => t !== tag));
  };

  const handleSave = () => {
    if (!title.trim() || !id) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      return;
    }

    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);

    const updates: Partial<Recipe> = {
      title: title.trim(),
      description: description.trim() || 'A delicious homemade recipe.',
      prepTime: prepTime.trim() || '15 min',
      cookTime: cookTime.trim() || '30 min',
      servings: parseInt(servings, 10) || 4,
      difficulty,
      ingredients: ingredients.filter((i) => i.trim()),
      instructions: instructions.filter((i) => i.trim()),
      imageUrl: imageUrl || recipe?.imageUrl || '',
      tags: tags.length > 0 ? tags : ['Homemade'],
    };

    updateRecipe(id, updates);
    router.back();
  };

  const difficultyColor = {
    Easy: '#4ade80',
    Medium: '#fbbf24',
    Hard: '#f87171',
  };

  if (!recipe) {
    return (
      <View className="flex-1 bg-stone-50 items-center justify-center">
        <Text className="text-stone-400">Recipe not found</Text>
      </View>
    );
  }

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
            height: 200,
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
              className="px-6 flex-row items-center justify-between mb-6"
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
              <Text className="text-xl font-bold text-stone-800">Edit Recipe</Text>
              <Pressable
                onPress={handleSave}
                className="w-10 h-10 bg-amber-600 rounded-full items-center justify-center shadow-sm active:opacity-80"
              >
                <Save size={20} color="#fff" />
              </Pressable>
            </View>

            <View className="px-6">
              {/* Image Picker */}
              <Animated.View entering={FadeInDown.delay(50)} className="mb-5">
                <Text className="text-sm font-medium text-stone-500 mb-2">
                  Recipe Photo
                </Text>
                <Pressable
                  onPress={() => {
                    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                    setShowImagePicker(true);
                  }}
                  className="active:opacity-80"
                >
                  {imageUrl ? (
                    <View className="relative rounded-2xl overflow-hidden">
                      <Image
                        source={{ uri: imageUrl }}
                        className="w-full h-48 rounded-2xl"
                        resizeMode="cover"
                      />
                      <View className="absolute inset-0 bg-black/20 items-center justify-center">
                        <View className="bg-white/90 px-4 py-2 rounded-full flex-row items-center">
                          <Camera size={18} color="#44403c" />
                          <Text className="text-stone-700 font-medium ml-2">
                            Change Photo
                          </Text>
                        </View>
                      </View>
                    </View>
                  ) : (
                    <View className="bg-white rounded-2xl border-2 border-dashed border-stone-300 h-48 items-center justify-center">
                      <View className="w-16 h-16 bg-amber-100 rounded-full items-center justify-center mb-3">
                        <Camera size={28} color="#b45309" />
                      </View>
                      <Text className="text-stone-600 font-medium">
                        Add a photo
                      </Text>
                      <Text className="text-stone-400 text-sm mt-1">
                        Take a photo or choose from library
                      </Text>
                    </View>
                  )}
                </Pressable>
              </Animated.View>

              {/* Title */}
              <Animated.View entering={FadeInDown.delay(100)}>
                <Text className="text-sm font-medium text-stone-500 mb-2">
                  Recipe Title *
                </Text>
                <TextInput
                  value={title}
                  onChangeText={setTitle}
                  placeholder="e.g., Grandma's Apple Pie"
                  placeholderTextColor="#a8a29e"
                  className="bg-white rounded-xl px-4 py-3 text-stone-800 text-base border border-stone-200"
                />
              </Animated.View>

              {/* Description */}
              <Animated.View entering={FadeInDown.delay(150)} className="mt-5">
                <Text className="text-sm font-medium text-stone-500 mb-2">
                  Description
                </Text>
                <TextInput
                  value={description}
                  onChangeText={setDescription}
                  placeholder="A brief description of your recipe..."
                  placeholderTextColor="#a8a29e"
                  multiline
                  numberOfLines={3}
                  className="bg-white rounded-xl px-4 py-3 text-stone-800 text-base border border-stone-200 min-h-[80px]"
                  textAlignVertical="top"
                />
              </Animated.View>

              {/* Time & Servings */}
              <Animated.View
                entering={FadeInDown.delay(250)}
                className="mt-5 flex-row space-x-3"
              >
                <View className="flex-1">
                  <Text className="text-sm font-medium text-stone-500 mb-2">
                    Prep Time
                  </Text>
                  <View className="flex-row items-center bg-white rounded-xl border border-stone-200">
                    <View className="pl-4">
                      <Clock size={18} color="#a8a29e" />
                    </View>
                    <TextInput
                      value={prepTime}
                      onChangeText={setPrepTime}
                      placeholder="15 min"
                      placeholderTextColor="#a8a29e"
                      className="flex-1 px-3 py-3 text-stone-800 text-base"
                    />
                  </View>
                </View>

                <View className="flex-1 ml-3">
                  <Text className="text-sm font-medium text-stone-500 mb-2">
                    Cook Time
                  </Text>
                  <View className="flex-row items-center bg-white rounded-xl border border-stone-200">
                    <View className="pl-4">
                      <Clock size={18} color="#a8a29e" />
                    </View>
                    <TextInput
                      value={cookTime}
                      onChangeText={setCookTime}
                      placeholder="30 min"
                      placeholderTextColor="#a8a29e"
                      className="flex-1 px-3 py-3 text-stone-800 text-base"
                    />
                  </View>
                </View>

                <View className="flex-1 ml-3">
                  <Text className="text-sm font-medium text-stone-500 mb-2">
                    Servings
                  </Text>
                  <View className="flex-row items-center bg-white rounded-xl border border-stone-200">
                    <View className="pl-4">
                      <Users size={18} color="#a8a29e" />
                    </View>
                    <TextInput
                      value={servings}
                      onChangeText={setServings}
                      placeholder="4"
                      placeholderTextColor="#a8a29e"
                      keyboardType="number-pad"
                      className="flex-1 px-3 py-3 text-stone-800 text-base"
                    />
                  </View>
                </View>
              </Animated.View>

              {/* Difficulty */}
              <Animated.View entering={FadeInDown.delay(300)} className="mt-5">
                <Text className="text-sm font-medium text-stone-500 mb-2">
                  Difficulty
                </Text>
                <View className="flex-row space-x-3">
                  {difficultyOptions.map((option) => (
                    <Pressable
                      key={option}
                      onPress={() => {
                        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                        setDifficulty(option);
                      }}
                      className={cn(
                        'flex-1 py-3 rounded-xl items-center border',
                        difficulty === option
                          ? 'border-2'
                          : 'bg-white border-stone-200',
                        option !== 'Easy' && 'ml-3'
                      )}
                      style={
                        difficulty === option
                          ? {
                              backgroundColor: difficultyColor[option] + '20',
                              borderColor: difficultyColor[option],
                            }
                          : undefined
                      }
                    >
                      <ChefHat
                        size={18}
                        color={
                          difficulty === option
                            ? difficultyColor[option]
                            : '#a8a29e'
                        }
                      />
                      <Text
                        className={cn(
                          'mt-1 font-medium',
                          difficulty === option
                            ? 'font-semibold'
                            : 'text-stone-500'
                        )}
                        style={
                          difficulty === option
                            ? { color: difficultyColor[option] }
                            : undefined
                        }
                      >
                        {option}
                      </Text>
                    </Pressable>
                  ))}
                </View>
              </Animated.View>

              {/* Tags */}
              <Animated.View entering={FadeInDown.delay(350)} className="mt-5">
                <Text className="text-sm font-medium text-stone-500 mb-2">
                  Tags
                </Text>
                <View className="flex-row items-center bg-white rounded-xl border border-stone-200">
                  <TextInput
                    value={tagInput}
                    onChangeText={setTagInput}
                    placeholder="Add a tag..."
                    placeholderTextColor="#a8a29e"
                    onSubmitEditing={addTag}
                    className="flex-1 px-4 py-3 text-stone-800 text-base"
                  />
                  <Pressable
                    onPress={addTag}
                    className="pr-3 active:opacity-70"
                  >
                    <Plus size={22} color="#b45309" />
                  </Pressable>
                </View>
                {tags.length > 0 && (
                  <View className="flex-row flex-wrap mt-3 gap-2">
                    {tags.map((tag) => (
                      <Pressable
                        key={tag}
                        onPress={() => removeTag(tag)}
                        className="flex-row items-center bg-amber-100 px-3 py-1.5 rounded-full"
                      >
                        <Text className="text-amber-800 text-sm">{tag}</Text>
                        <X size={14} color="#92400e" className="ml-1" />
                      </Pressable>
                    ))}
                  </View>
                )}
              </Animated.View>

              {/* Ingredients */}
              <Animated.View entering={FadeInDown.delay(400)} className="mt-6">
                <Text className="text-lg font-bold text-stone-800 mb-3">
                  Ingredients
                </Text>
                {ingredients.map((ingredient, index) => (
                  <View key={index} className="flex-row items-center mb-3">
                    <View className="w-2 h-2 rounded-full bg-amber-500 mr-3" />
                    <TextInput
                      value={ingredient}
                      onChangeText={(v) => updateIngredient(index, v)}
                      placeholder={`Ingredient ${index + 1}`}
                      placeholderTextColor="#a8a29e"
                      className="flex-1 bg-white rounded-xl px-4 py-3 text-stone-800 text-base border border-stone-200"
                    />
                    {ingredients.length > 1 && (
                      <Pressable
                        onPress={() => removeIngredient(index)}
                        className="ml-2 p-2 active:opacity-70"
                      >
                        <X size={20} color="#a8a29e" />
                      </Pressable>
                    )}
                  </View>
                ))}
                <Pressable
                  onPress={addIngredient}
                  className="flex-row items-center justify-center py-3 border border-dashed border-stone-300 rounded-xl active:opacity-70"
                >
                  <Plus size={18} color="#78716c" />
                  <Text className="text-stone-500 ml-2">Add Ingredient</Text>
                </Pressable>
              </Animated.View>

              {/* Instructions */}
              <Animated.View entering={FadeInDown.delay(450)} className="mt-6">
                <Text className="text-lg font-bold text-stone-800 mb-3">
                  Instructions
                </Text>
                {instructions.map((instruction, index) => (
                  <View key={index} className="flex-row items-start mb-3">
                    <View className="w-7 h-7 rounded-full bg-amber-100 items-center justify-center mr-3 mt-2">
                      <Text className="text-amber-800 font-semibold text-sm">
                        {index + 1}
                      </Text>
                    </View>
                    <TextInput
                      value={instruction}
                      onChangeText={(v) => updateInstruction(index, v)}
                      placeholder={`Step ${index + 1}`}
                      placeholderTextColor="#a8a29e"
                      multiline
                      className="flex-1 bg-white rounded-xl px-4 py-3 text-stone-800 text-base border border-stone-200 min-h-[60px]"
                      textAlignVertical="top"
                    />
                    {instructions.length > 1 && (
                      <Pressable
                        onPress={() => removeInstruction(index)}
                        className="ml-2 p-2 active:opacity-70"
                      >
                        <X size={20} color="#a8a29e" />
                      </Pressable>
                    )}
                  </View>
                ))}
                <Pressable
                  onPress={addInstruction}
                  className="flex-row items-center justify-center py-3 border border-dashed border-stone-300 rounded-xl active:opacity-70"
                >
                  <Plus size={18} color="#78716c" />
                  <Text className="text-stone-500 ml-2">Add Step</Text>
                </Pressable>
              </Animated.View>

              {/* Save Button */}
              <Animated.View entering={FadeInDown.delay(500)} className="mt-8">
                <Pressable
                  onPress={handleSave}
                  className="py-4 rounded-2xl items-center active:opacity-80"
                  style={{ backgroundColor: '#b45309' }}
                >
                  <Text className="text-white font-bold text-lg">Save Changes</Text>
                </Pressable>
              </Animated.View>
            </View>
          </ScrollView>
        </KeyboardAvoidingView>

        {/* Image Picker Modal */}
        <ImagePickerModal
          visible={showImagePicker}
          onClose={() => setShowImagePicker(false)}
          onImageSelected={(uri) => setImageUrl(uri)}
        />
      </View>
    </>
  );
}
