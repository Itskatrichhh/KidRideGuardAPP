// This file is intentionally left as a transparent passthrough.
// The original Expo template put tab navigation here, but this project
// uses role-specific layouts (driver/, admin/, parent/, superadmin/) instead.
// Expo Router requires a _layout.tsx in every folder — this one does nothing.
import { Slot } from 'expo-router';
export default function TabsLayout() {
  return <Slot />;
}
