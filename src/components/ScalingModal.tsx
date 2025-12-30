import { useState, useMemo, useEffect } from 'react';
import {
  View,
  Text,
  Pressable,
  TextInput,
  ScrollView,
  Modal,
} from 'react-native';
import { X, Scale, Check, ChevronDown } from 'lucide-react-native';
import Animated, {
  FadeIn,
  FadeOut,
  SlideInDown,
  SlideOutDown,
  runOnJS,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import * as Haptics from 'expo-haptics';
import { cn } from '@/lib/cn';
import {
  scaleMultipliers,
  ScaleMultiplier,
  parseIngredient,
  calculateMultiplierFromIngredient,
} from '@/lib/recipeScaling';

interface ScalingModalProps {
  visible: boolean;
  onClose: () => void;
  ingredients: string[];
  currentMultiplier: number;
  onApplyScale: (multiplier: number, saveAsDefault: boolean) => void;
}

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

export default function ScalingModal({
  visible,
  onClose,
  ingredients,
  currentMultiplier,
  onApplyScale,
}: ScalingModalProps) {
  const [selectedMultiplier, setSelectedMultiplier] = useState(currentMultiplier);
  const [customMultiplier, setCustomMultiplier] = useState('');
  const [showIngredientPicker, setShowIngredientPicker] = useState(false);
  const [selectedIngredient, setSelectedIngredient] = useState<string | null>(null);
  const [targetQuantity, setTargetQuantity] = useState('');

  // Parse ingredients to find ones with quantities
  const ingredientsWithQuantities = useMemo(() => {
    return ingredients
      .map((ing, index) => ({
        original: ing,
        index,
        parsed: parseIngredient(ing),
      }))
      .filter((item) => item.parsed.quantity !== null);
  }, [ingredients]);

  const handleMultiplierSelect = (mult: ScaleMultiplier) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setSelectedMultiplier(mult.value);
    setCustomMultiplier('');
    setSelectedIngredient(null);
    setTargetQuantity('');
  };

  const handleCustomMultiplierChange = (value: string) => {
    setCustomMultiplier(value);
    const num = parseFloat(value);
    if (!isNaN(num) && num > 0) {
      setSelectedMultiplier(num);
      setSelectedIngredient(null);
      setTargetQuantity('');
    }
  };

  const handleIngredientSelect = (ingredient: string) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setSelectedIngredient(ingredient);
    setShowIngredientPicker(false);
    setTargetQuantity('');
    setCustomMultiplier('');
  };

  const handleTargetQuantityChange = (value: string) => {
    setTargetQuantity(value);
    const target = parseFloat(value);
    if (!isNaN(target) && target > 0 && selectedIngredient) {
      const multiplier = calculateMultiplierFromIngredient(selectedIngredient, target);
      if (multiplier !== null) {
        setSelectedMultiplier(multiplier);
      }
    }
  };

  const handleApply = (saveAsDefault: boolean) => {
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    onApplyScale(selectedMultiplier, saveAsDefault);
    onClose();
  };

  const handleClose = () => {
    setSelectedMultiplier(currentMultiplier);
    setCustomMultiplier('');
    setSelectedIngredient(null);
    setTargetQuantity('');
    setShowIngredientPicker(false);
    onClose();
  };

  const selectedIngredientParsed = selectedIngredient
    ? parseIngredient(selectedIngredient)
    : null;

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

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={handleClose}
    >
      <View className="flex-1 bg-black/50 justify-end">
        <Pressable className="flex-1" onPress={handleClose} />

        <View className="bg-white rounded-t-3xl">
          {/* Header */}
          <View className="flex-row items-center justify-between px-6 pt-6 pb-4 border-b border-stone-100">
            <View className="flex-row items-center">
              <Scale size={22} color="#b45309" />
              <Text className="text-xl font-bold text-stone-800 ml-2">
                Scale Recipe
              </Text>
            </View>
            <Pressable
              onPress={handleClose}
              className="w-8 h-8 bg-stone-100 rounded-full items-center justify-center"
            >
              <X size={18} color="#78716c" />
            </Pressable>
          </View>

          <ScrollView className="px-6 py-4" style={{ maxHeight: 500 }}>
            {/* Current Scale Indicator */}
            <View className="bg-amber-50 rounded-xl p-4 mb-5">
              <Text className="text-amber-800 text-center">
                Current scale:{' '}
                <Text className="font-bold text-lg">
                  {formatMultiplier(selectedMultiplier)}
                </Text>
              </Text>
            </View>

            {/* Preset Multipliers */}
            <Text className="text-sm font-medium text-stone-500 mb-3">
              Scale by multiplier
            </Text>
            <View className="flex-row flex-wrap gap-2 mb-6">
              {scaleMultipliers.map((mult) => {
                const isSelected = Math.abs(selectedMultiplier - mult.value) < 0.01;
                return (
                  <Pressable
                    key={mult.label}
                    onPress={() => handleMultiplierSelect(mult)}
                    className={cn(
                      'px-5 py-3 rounded-xl border-2',
                      isSelected
                        ? 'bg-amber-100 border-amber-500'
                        : 'bg-white border-stone-200'
                    )}
                  >
                    <Text
                      className={cn(
                        'font-semibold text-base',
                        isSelected ? 'text-amber-700' : 'text-stone-600'
                      )}
                    >
                      {mult.label}
                    </Text>
                  </Pressable>
                );
              })}
            </View>

            {/* Custom Multiplier */}
            <Text className="text-sm font-medium text-stone-500 mb-2">
              Or enter custom multiplier
            </Text>
            <View className="flex-row items-center bg-white rounded-xl border border-stone-200 mb-6">
              <TextInput
                value={customMultiplier}
                onChangeText={handleCustomMultiplierChange}
                placeholder="e.g., 1.5"
                placeholderTextColor="#a8a29e"
                keyboardType="decimal-pad"
                className="flex-1 px-4 py-3 text-stone-800 text-base"
              />
              <Text className="pr-4 text-stone-400">×</Text>
            </View>

            {/* Scale by Ingredient */}
            <Text className="text-sm font-medium text-stone-500 mb-2">
              Or scale based on ingredient quantity
            </Text>

            {/* Ingredient Selector */}
            <Pressable
              onPress={() => {
                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                setShowIngredientPicker(!showIngredientPicker);
              }}
              className="bg-white rounded-xl border border-stone-200 px-4 py-3 flex-row items-center justify-between mb-2"
            >
              <Text
                className={
                  selectedIngredient ? 'text-stone-800' : 'text-stone-400'
                }
                numberOfLines={1}
              >
                {selectedIngredient || 'Select an ingredient...'}
              </Text>
              <ChevronDown
                size={20}
                color="#78716c"
                style={{
                  transform: [{ rotate: showIngredientPicker ? '180deg' : '0deg' }],
                }}
              />
            </Pressable>

            {/* Ingredient Picker Dropdown */}
            {showIngredientPicker && (
              <View className="bg-stone-50 rounded-xl border border-stone-200 mb-2 max-h-40">
                <ScrollView nestedScrollEnabled>
                  {ingredientsWithQuantities.length === 0 ? (
                    <Text className="text-stone-400 text-center py-4">
                      No ingredients with quantities found
                    </Text>
                  ) : (
                    ingredientsWithQuantities.map((item) => (
                      <Pressable
                        key={item.index}
                        onPress={() => handleIngredientSelect(item.original)}
                        className="px-4 py-3 border-b border-stone-200 last:border-b-0 active:bg-stone-100"
                      >
                        <Text className="text-stone-700">{item.original}</Text>
                      </Pressable>
                    ))
                  )}
                </ScrollView>
              </View>
            )}

            {/* Target Quantity Input */}
            {selectedIngredient && selectedIngredientParsed && (
              <View className="mt-2 mb-4">
                <Text className="text-sm text-stone-500 mb-2">
                  Current: {selectedIngredientParsed.quantity}{' '}
                  {selectedIngredientParsed.unit} {selectedIngredientParsed.name}
                </Text>
                <View className="flex-row items-center">
                  <Text className="text-stone-600 mr-2">Scale to:</Text>
                  <TextInput
                    value={targetQuantity}
                    onChangeText={handleTargetQuantityChange}
                    placeholder="Enter quantity"
                    placeholderTextColor="#a8a29e"
                    keyboardType="decimal-pad"
                    className="flex-1 bg-white rounded-xl border border-stone-200 px-4 py-3 text-stone-800"
                  />
                  <Text className="text-stone-500 ml-2">
                    {selectedIngredientParsed.unit}
                  </Text>
                </View>
              </View>
            )}
          </ScrollView>

          {/* Action Buttons */}
          <View className="px-6 pb-8 pt-4 border-t border-stone-100">
            <View className="flex-row space-x-3">
              <Pressable
                onPress={() => handleApply(false)}
                className="flex-1 py-4 rounded-xl bg-stone-200 flex-row items-center justify-center active:opacity-80"
              >
                <Text className="text-stone-800 font-semibold">
                  Apply Temporarily
                </Text>
              </Pressable>

              <Pressable
                onPress={() => handleApply(true)}
                className="flex-1 py-4 rounded-xl flex-row items-center justify-center active:opacity-80 ml-3"
                style={{ backgroundColor: '#b45309' }}
              >
                <Check size={18} color="#fff" />
                <Text className="text-white font-semibold ml-2">
                  Save as Default
                </Text>
              </Pressable>
            </View>
          </View>
        </View>
      </View>
    </Modal>
  );
}
