import { Redirect } from 'expo-router';

// Entry point — AuthGate in _layout handles the real routing,
// this just gives Expo Router a concrete initial route.
export default function Index() {
  return <Redirect href="/sign-in" />;
}
