import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as FileSystem from 'expo-file-system';
import * as ImagePicker from 'expo-image-picker';

export interface Asset {
  id: string;
  uri: string;
  localUri: string;
  filename: string;
  type: 'image' | 'video';
  width: number;
  height: number;
  fileSize?: number;
  createdAt: number;
  tags: string[];
}

interface AssetStore {
  assets: Asset[];
  addAsset: (asset: Asset) => void;
  removeAsset: (id: string) => Promise<void>;
  updateAsset: (id: string, updates: Partial<Asset>) => void;
  getAsset: (id: string) => Asset | undefined;
  getAssetsByTag: (tag: string) => Asset[];
}

// Directory for storing recipe images
export const ASSETS_DIRECTORY = `${FileSystem.documentDirectory}recipe-assets/`;

// Ensure assets directory exists
export async function ensureAssetsDirectory(): Promise<void> {
  const dirInfo = await FileSystem.getInfoAsync(ASSETS_DIRECTORY);
  if (!dirInfo.exists) {
    await FileSystem.makeDirectoryAsync(ASSETS_DIRECTORY, { intermediates: true });
  }
}

// Generate unique filename
export function generateAssetFilename(extension: string = 'jpg'): string {
  const timestamp = Date.now();
  const random = Math.random().toString(36).substring(2, 8);
  return `recipe_${timestamp}_${random}.${extension}`;
}

// Copy image to local assets directory
export async function saveImageToAssets(sourceUri: string): Promise<{ localUri: string; filename: string }> {
  await ensureAssetsDirectory();

  const extension = sourceUri.split('.').pop()?.toLowerCase() || 'jpg';
  const filename = generateAssetFilename(extension);
  const localUri = `${ASSETS_DIRECTORY}${filename}`;

  await FileSystem.copyAsync({
    from: sourceUri,
    to: localUri,
  });

  return { localUri, filename };
}

// Delete image from local assets
export async function deleteImageFromAssets(localUri: string): Promise<void> {
  try {
    const info = await FileSystem.getInfoAsync(localUri);
    if (info.exists) {
      await FileSystem.deleteAsync(localUri, { idempotent: true });
    }
  } catch (error) {
    console.log('Error deleting asset:', error);
  }
}

// Request permissions
export async function requestCameraPermissions(): Promise<boolean> {
  const { status } = await ImagePicker.requestCameraPermissionsAsync();
  return status === 'granted';
}

export async function requestMediaLibraryPermissions(): Promise<boolean> {
  const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
  return status === 'granted';
}

// Pick image from library
export async function pickImageFromLibrary(options?: {
  allowsEditing?: boolean;
  aspect?: [number, number];
  quality?: number;
}): Promise<ImagePicker.ImagePickerAsset | null> {
  const hasPermission = await requestMediaLibraryPermissions();
  if (!hasPermission) {
    return null;
  }

  const result = await ImagePicker.launchImageLibraryAsync({
    mediaTypes: ['images'],
    allowsEditing: options?.allowsEditing ?? true,
    aspect: options?.aspect ?? [4, 3],
    quality: options?.quality ?? 0.8,
  });

  if (result.canceled || !result.assets[0]) {
    return null;
  }

  return result.assets[0];
}

// Take photo with camera
export async function takePhotoWithCamera(options?: {
  allowsEditing?: boolean;
  aspect?: [number, number];
  quality?: number;
}): Promise<ImagePicker.ImagePickerAsset | null> {
  const hasPermission = await requestCameraPermissions();
  if (!hasPermission) {
    return null;
  }

  const result = await ImagePicker.launchCameraAsync({
    mediaTypes: ['images'],
    allowsEditing: options?.allowsEditing ?? true,
    aspect: options?.aspect ?? [4, 3],
    quality: options?.quality ?? 0.8,
    cameraType: ImagePicker.CameraType.back,
  });

  if (result.canceled || !result.assets[0]) {
    return null;
  }

  return result.assets[0];
}

// Pick multiple images
export async function pickMultipleImages(selectionLimit: number = 10): Promise<ImagePicker.ImagePickerAsset[]> {
  const hasPermission = await requestMediaLibraryPermissions();
  if (!hasPermission) {
    return [];
  }

  const result = await ImagePicker.launchImageLibraryAsync({
    mediaTypes: ['images'],
    allowsMultipleSelection: true,
    selectionLimit,
    quality: 0.8,
  });

  if (result.canceled) {
    return [];
  }

  return result.assets;
}

// Create asset from picker result
export async function createAssetFromPickerResult(
  pickerAsset: ImagePicker.ImagePickerAsset,
  tags: string[] = []
): Promise<Asset> {
  const { localUri, filename } = await saveImageToAssets(pickerAsset.uri);

  const fileInfo = await FileSystem.getInfoAsync(localUri);

  return {
    id: Date.now().toString() + Math.random().toString(36).substring(2, 8),
    uri: pickerAsset.uri,
    localUri,
    filename,
    type: 'image',
    width: pickerAsset.width,
    height: pickerAsset.height,
    fileSize: fileInfo.exists ? (fileInfo as any).size : undefined,
    createdAt: Date.now(),
    tags,
  };
}

// Asset store
export const useAssetStore = create<AssetStore>()(
  persist(
    (set, get) => ({
      assets: [],

      addAsset: (asset) => set((state) => ({
        assets: [asset, ...state.assets],
      })),

      removeAsset: async (id) => {
        const asset = get().getAsset(id);
        if (asset) {
          await deleteImageFromAssets(asset.localUri);
        }
        set((state) => ({
          assets: state.assets.filter((a) => a.id !== id),
        }));
      },

      updateAsset: (id, updates) => set((state) => ({
        assets: state.assets.map((a) =>
          a.id === id ? { ...a, ...updates } : a
        ),
      })),

      getAsset: (id) => get().assets.find((a) => a.id === id),

      getAssetsByTag: (tag) => get().assets.filter((a) => a.tags.includes(tag)),
    }),
    {
      name: 'asset-storage',
      storage: createJSONStorage(() => AsyncStorage),
    }
  )
);

// Get total storage used by assets
export async function getAssetsStorageSize(): Promise<number> {
  try {
    await ensureAssetsDirectory();
    const files = await FileSystem.readDirectoryAsync(ASSETS_DIRECTORY);
    let totalSize = 0;

    for (const file of files) {
      const info = await FileSystem.getInfoAsync(`${ASSETS_DIRECTORY}${file}`);
      if (info.exists && (info as any).size) {
        totalSize += (info as any).size;
      }
    }

    return totalSize;
  } catch (error) {
    console.log('Error calculating storage size:', error);
    return 0;
  }
}

// Format bytes to human readable
export function formatBytes(bytes: number): string {
  if (bytes === 0) return '0 B';
  const k = 1024;
  const sizes = ['B', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return `${parseFloat((bytes / Math.pow(k, i)).toFixed(1))} ${sizes[i]}`;
}
