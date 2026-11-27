// The very first screen the app opens.
// Why: we do not yet know whether the shopkeeper is logged in, so this screen
// quietly checks the saved token and then sends them to the right place.
import { useEffect, useState } from 'react';
import { Redirect } from 'expo-router';
import LoadingView from '../src/components/LoadingView';
import { callApi } from '../src/api/client';
import { clearTokens, readAccessToken } from '../src/storage/token';
import { strings } from '../src/strings/en';

export default function StartScreen() {
  const [isLoading, setIsLoading] = useState(true);
  const [nextRoute, setNextRoute] = useState('/login');

  // Runs once when the app opens: read the saved token and decide where to go.
  useEffect(() => {
    async function findStartingRoute() {
      try {
        const savedToken = await readAccessToken();
        if (!savedToken) {
          setNextRoute('/login');
        } else {
          const reply = await callApi('/api/auth/me', { token: savedToken });
          setNextRoute(reply.user.storeId ? '/home' : '/store-setup');
        }
      } catch (error) {
        // The token is missing or no longer valid, so start again at login.
        await clearTokens();
        setNextRoute('/login');
      }
      setIsLoading(false);
    }
    findStartingRoute();
  }, []);

  if (isLoading) {
    return <LoadingView message={strings.start.checking} />;
  }
  return <Redirect href={nextRoute} />;
}
