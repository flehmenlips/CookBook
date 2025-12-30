import { useState } from 'react';
import {
  View,
  Text,
  Pressable,
  Modal,
  Image,
  ScrollView,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { X, Camera, ImageIcon, FolderOpen, Check } from 'lucide-react-native';
import * as Haptics from 'expo-haptics';
import {
  pickImageFromLibrary,
  takePhotoWithCamera,
  createAssetFromPickerResult,
  useAssetStore,
  Asset,
} from '@/lib/assetStore';

interface ImagePickerModalProps {
  visible: boolean;
  onClose: () => void;
  onImageSelected: (imageUri: string, asset?: Asset) => void;
  showAssetLibrary?: boolean;
}

export default function ImagePickerModal({
  visible,
  onClose,
  onImageSelected,
  showAssetLibrary = true,
}: ImagePickerModalProps) {
  const [isLoading, setIsLoading] = useState(false);
  const [showLibrary, setShowLibrary] = useState(false);

  const assets = useAssetStore((s) => s.assets);
  const addAsset = useAssetStore((s) => s.addAsset);

  const handleTakePhoto = async () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    setIsLoading(true);

    try {
      const result = await takePhotoWithCamera();
      if (result) {
        const asset = await createAssetFromPickerResult(result, ['recipe']);
        addAsset(asset);
        onImageSelected(asset.localUri, asset);
        onClose();
      }
    } catch (error) {
      console.log('Error taking photo:', error);
      Alert.alert('Error', 'Failed to take photo. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  const handlePickFromLibrary = async () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    setIsLoading(true);

    try {
      const result = await pickImageFromLibrary();
      if (result) {
        const asset = await createAssetFromPickerResult(result, ['recipe']);
        addAsset(asset);
        onImageSelected(asset.localUri, asset);
        onClose();
      }
    } catch (error) {
      console.log('Error picking image:', error);
      Alert.alert('Error', 'Failed to select image. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleSelectFromAssets = (asset: Asset) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    onImageSelected(asset.localUri, asset);
    onClose();
  };

  const handleClose = () => {
    setShowLibrary(false);
    onClose();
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
            <Text className="text-xl font-bold text-stone-800">
              {showLibrary ? 'My Photos' : 'Add Photo'}
            </Text>
            <Pressable
              onPress={handleClose}
              className="w-8 h-8 bg-stone-100 rounded-full items-center justify-center"
            >
              <X size={18} color="#78716c" />
            </Pressable>
          </View>

          {isLoading ? (
            <View className="py-16 items-center">
              <ActivityIndicator size="large" color="#b45309" />
              <Text className="text-stone-500 mt-4">Processing image...</Text>
            </View>
          ) : showLibrary ? (
            /* Asset Library View */
            <View>
              <Pressable
                onPress={() => setShowLibrary(false)}
                className="mx-6 mt-4 mb-2"
              >
                <Text className="text-amber-700 font-medium">← Back to options</Text>
              </Pressable>

              {assets.length === 0 ? (
                <View className="py-16 items-center">
                  <ImageIcon size={48} color="#d6d3d1" />
                  <Text className="text-stone-400 mt-4">No photos yet</Text>
                  <Text className="text-stone-400 text-sm">
                    Take a photo or import from library
                  </Text>
                </View>
              ) : (
                <ScrollView
                  className="px-4 pb-8"
                  style={{ maxHeight: 400 }}
                  showsVerticalScrollIndicator={false}
                >
                  <View className="flex-row flex-wrap">
                    {assets.map((asset) => (
                      <Pressable
                        key={asset.id}
                        onPress={() => handleSelectFromAssets(asset)}
                        className="w-1/3 p-1"
                      >
                        <View className="aspect-square rounded-xl overflow-hidden bg-stone-100">
                          <Image
                            source={{ uri: asset.localUri }}
                            className="w-full h-full"
                            resizeMode="cover"
                          />
                        </View>
                      </Pressable>
                    ))}
                  </View>
                </ScrollView>
              )}

              <View className="h-8" />
            </View>
          ) : (
            /* Options View */
            <View className="px-6 py-4">
              {/* Take Photo */}
              <Pressable
                onPress={handleTakePhoto}
                className="flex-row items-center bg-stone-50 rounded-2xl p-4 mb-3 active:opacity-80"
              >
                <View className="w-12 h-12 bg-amber-100 rounded-full items-center justify-center">
                  <Camera size={24} color="#b45309" />
                </View>
                <View className="ml-4 flex-1">
                  <Text className="text-stone-800 font-semibold text-base">
                    Take Photo
                  </Text>
                  <Text className="text-stone-500 text-sm">
                    Use your camera to capture a new photo
                  </Text>
                </View>
              </Pressable>

              {/* Choose from Library */}
              <Pressable
                onPress={handlePickFromLibrary}
                className="flex-row items-center bg-stone-50 rounded-2xl p-4 mb-3 active:opacity-80"
              >
                <View className="w-12 h-12 bg-blue-100 rounded-full items-center justify-center">
                  <ImageIcon size={24} color="#2563eb" />
                </View>
                <View className="ml-4 flex-1">
                  <Text className="text-stone-800 font-semibold text-base">
                    Photo Library
                  </Text>
                  <Text className="text-stone-500 text-sm">
                    Choose from your device's photo library
                  </Text>
                </View>
              </Pressable>

              {/* Choose from Saved Assets */}
              {showAssetLibrary && assets.length > 0 && (
                <Pressable
                  onPress={() => {
                    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                    setShowLibrary(true);
                  }}
                  className="flex-row items-center bg-stone-50 rounded-2xl p-4 active:opacity-80"
                >
                  <View className="w-12 h-12 bg-green-100 rounded-full items-center justify-center">
                    <FolderOpen size={24} color="#16a34a" />
                  </View>
                  <View className="ml-4 flex-1">
                    <Text className="text-stone-800 font-semibold text-base">
                      My Photos
                    </Text>
                    <Text className="text-stone-500 text-sm">
                      Choose from {assets.length} saved photo{assets.length !== 1 ? 's' : ''}
                    </Text>
                  </View>
                </Pressable>
              )}

              <View className="h-8" />
            </View>
          )}
        </View>
      </View>
    </Modal>
  );
}
