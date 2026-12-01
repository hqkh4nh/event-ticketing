import type { CameraViewProps } from 'expo-camera';
import type { ComponentType } from 'react';

// Web check-in uses manual entry. Avoid starting Expo Camera's barcode worker.
export const CameraView: ComponentType<CameraViewProps> = () => null;

export function useCameraPermissions() {
  return [null, async () => ({ granted: false })] as const;
}
