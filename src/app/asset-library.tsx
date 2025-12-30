import { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  ScrollView,
  Pressable,
  Image,
  Alert,
  RefreshControl,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter, Stack } from 'expo-router';
import {
  ArrowLeft,
  Camera,
  ImageIcon,
  Trash2,
  Check,
  X,
  FolderOpen,
  HardDrive,
  Plus,
} from 'lucide-react-native';
import Animated, { FadeInDown, FadeIn, Layout } from 'react-native-reanimated';
import * as Haptics from 'expo-haptics';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  useAssetStore,
  Asset,
  getAssetsStorageSize,
  formatBytes,
  pickImageFromLibrary,
  takePhotoWithCamera,
  createAssetFromPickerResult,
  pickMultipleImages,
} from '@/lib/assetStore';

export default function AssetLibraryScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();

  const assets = useAssetStore((s) => s.assets);
  const addAsset = useAssetStore((s) => s.addAsset);
  const removeAsset = useAssetStore((s) => s.removeAsset);

  const [storageSize, setStorageSize] = useState(0);
  const [isSelecting, setIsSelecting] = useState(false);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [refreshing, setRefreshing] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  const loadStorageSize = useCallback(async () => {
    const size = await getAssetsStorageSize();
    setStorageSize(size);
  }, []);

  useEffect(() => {
    loadStorageSize();
  }, [assets.length, loadStorageSize]);

  const onRefresh = async () => {
    setRefreshing(true);
    await loadStorageSize();
    setRefreshing(false);
  };

  const toggleSelection = (id: string) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((i) => i !== id) : [...prev, id]
    );
  };

  const handleDeleteSelected = () => {
    if (selectedIds.length === 0) return;

    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
    Alert.alert(
      'Delete Photos',
      `Are you sure you want to delete ${selectedIds.length} photo${selectedIds.length !== 1 ? 's' : ''}? This cannot be undone.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            for (const id of selectedIds) {
              await removeAsset(id);
            }
            setSelectedIds([]);
            setIsSelecting(false);
            loadStorageSize();
          },
        },
      ]
    );
  };

  const handleTakePhoto = async () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    setIsLoading(true);

    try {
      const result = await takePhotoWithCamera();
      if (result) {
        const asset = await createAssetFromPickerResult(result, ['recipe']);
        addAsset(asset);
        loadStorageSize();
      }
    } catch (error) {
      console.log('Error taking photo:', error);
      Alert.alert('Error', 'Failed to take photo.');
    } finally {
      setIsLoading(false);
    }
  };

  const handlePickFromLibrary = async () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    setIsLoading(true);

    try {
      const results = await pickMultipleImages(10);
      for (const result of results) {
        const asset = await createAssetFromPickerResult(result, ['recipe']);
        addAsset(asset);
      }
      loadStorageSize();
    } catch (error) {
      console.log('Error picking images:', error);
      Alert.alert('Error', 'Failed to import photos.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleAssetPress = (asset: Asset) => {
    if (isSelecting) {
      toggleSelection(asset.id);
    } else {
      // Could navigate to asset detail view
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    }
  };

  const handleAssetLongPress = (asset: Asset) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    if (!isSelecting) {
      setIsSelecting(true);
      setSelectedIds([asset.id]);
    }
  };

  const cancelSelection = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setIsSelecting(false);
    setSelectedIds([]);
  };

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

        {/* Header */}
        <View
          style={{ paddingTop: insets.top + 8 }}
          className="px-6 flex-row items-center justify-between mb-4"
        >
          <Pressable
            onPress={() => {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
              if (isSelecting) {
                cancelSelection();
              } else {
                router.back();
              }
            }}
            className="w-10 h-10 bg-white rounded-full items-center justify-center shadow-sm active:opacity-70"
          >
            {isSelecting ? (
              <X size={22} color="#44403c" />
            ) : (
              <ArrowLeft size={22} color="#44403c" />
            )}
          </Pressable>

          <Text className="text-xl font-bold text-stone-800">
            {isSelecting ? `${selectedIds.length} Selected` : 'Photo Library'}
          </Text>

          {isSelecting ? (
            <Pressable
              onPress={handleDeleteSelected}
              disabled={selectedIds.length === 0}
              className="w-10 h-10 bg-red-500 rounded-full items-center justify-center shadow-sm active:opacity-80 disabled:opacity-50"
            >
              <Trash2 size={20} color="#fff" />
            </Pressable>
          ) : (
            <View className="w-10" />
          )}
        </View>

        <ScrollView
          className="flex-1"
          contentContainerStyle={{ paddingBottom: 40 }}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
          }
        >
          {/* Storage Info */}
          <Animated.View entering={FadeInDown.delay(100)} className="px-6 mb-6">
            <View className="bg-white rounded-2xl p-4 border border-stone-200 flex-row items-center">
              <View className="w-12 h-12 bg-amber-100 rounded-full items-center justify-center">
                <HardDrive size={24} color="#b45309" />
              </View>
              <View className="ml-4 flex-1">
                <Text className="text-stone-800 font-semibold">Storage Used</Text>
                <Text className="text-stone-500 text-sm">
                  {formatBytes(storageSize)} • {assets.length} photo{assets.length !== 1 ? 's' : ''}
                </Text>
              </View>
            </View>
          </Animated.View>

          {/* Action Buttons */}
          <Animated.View
            entering={FadeInDown.delay(200)}
            className="px-6 flex-row space-x-3 mb-6"
          >
            <Pressable
              onPress={handleTakePhoto}
              disabled={isLoading}
              className="flex-1 bg-stone-800 rounded-2xl p-4 flex-row items-center justify-center active:opacity-80 disabled:opacity-50"
            >
              <Camera size={20} color="#fff" />
              <Text className="text-white font-semibold ml-2">Take Photo</Text>
            </Pressable>

            <Pressable
              onPress={handlePickFromLibrary}
              disabled={isLoading}
              className="flex-1 rounded-2xl p-4 flex-row items-center justify-center active:opacity-80 disabled:opacity-50 ml-3"
              style={{ backgroundColor: '#b45309' }}
            >
              <Plus size={20} color="#fff" />
              <Text className="text-white font-semibold ml-2">Import</Text>
            </Pressable>
          </Animated.View>

          {/* Photos Grid */}
          <View className="px-4">
            {assets.length === 0 ? (
              <Animated.View
                entering={FadeInDown.delay(300)}
                className="items-center py-16"
              >
                <FolderOpen size={64} color="#d6d3d1" />
                <Text className="text-stone-400 text-lg mt-4">No photos yet</Text>
                <Text className="text-stone-400 text-sm mt-1 text-center px-8">
                  Take a photo or import from your device library to get started
                </Text>
              </Animated.View>
            ) : (
              <View className="flex-row flex-wrap">
                {assets.map((asset, index) => {
                  const isSelected = selectedIds.includes(asset.id);
                  return (
                    <Animated.View
                      key={asset.id}
                      entering={FadeInDown.delay(100 + index * 50)}
                      layout={Layout.springify()}
                      className="w-1/3 p-1"
                    >
                      <Pressable
                        onPress={() => handleAssetPress(asset)}
                        onLongPress={() => handleAssetLongPress(asset)}
                        className="aspect-square rounded-xl overflow-hidden bg-stone-200"
                      >
                        <Image
                          source={{ uri: asset.localUri }}
                          className="w-full h-full"
                          resizeMode="cover"
                        />

                        {/* Selection Overlay */}
                        {isSelecting && (
                          <View className="absolute inset-0 bg-black/20">
                            <View
                              className={`absolute top-2 right-2 w-6 h-6 rounded-full border-2 items-center justify-center ${
                                isSelected
                                  ? 'bg-amber-500 border-amber-500'
                                  : 'bg-white/80 border-white'
                              }`}
                            >
                              {isSelected && <Check size={14} color="#fff" />}
                            </View>
                          </View>
                        )}

                        {/* File Size Badge */}
                        {!isSelecting && asset.fileSize && (
                          <View className="absolute bottom-2 left-2 bg-black/60 px-2 py-0.5 rounded-full">
                            <Text className="text-white text-xs">
                              {formatBytes(asset.fileSize)}
                            </Text>
                          </View>
                        )}
                      </Pressable>
                    </Animated.View>
                  );
                })}
              </View>
            )}
          </View>
        </ScrollView>

        {/* Selection Actions Footer */}
        {isSelecting && selectedIds.length > 0 && (
          <Animated.View
            entering={FadeIn}
            className="absolute bottom-0 left-0 right-0 bg-white border-t border-stone-200"
            style={{ paddingBottom: insets.bottom + 8 }}
          >
            <View className="px-6 py-4 flex-row space-x-3">
              <Pressable
                onPress={cancelSelection}
                className="flex-1 py-3 rounded-xl bg-stone-200 items-center active:opacity-80"
              >
                <Text className="text-stone-800 font-semibold">Cancel</Text>
              </Pressable>
              <Pressable
                onPress={handleDeleteSelected}
                className="flex-1 py-3 rounded-xl bg-red-500 items-center active:opacity-80 ml-3"
              >
                <Text className="text-white font-semibold">
                  Delete ({selectedIds.length})
                </Text>
              </Pressable>
            </View>
          </Animated.View>
        )}
      </View>
    </>
  );
}
