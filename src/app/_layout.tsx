import {Stack, useRouter, useSegments} from 'expo-router';
import {StatusBar} from 'expo-status-bar';
import {useEffect} from 'react';
import {AuthProvider} from '@/context/auth-context';
import {FeedbackProvider} from '@/context/feedback-context';
import {colors} from '@/constants/theme';
import {useAuth} from '@/context/auth-context';
import {TERMS_VERSION} from '@/constants/terms';

export default function RootLayout() {
  return <FeedbackProvider><AuthProvider><StatusBar style="dark"/><AuthenticatedStack/></AuthProvider></FeedbackProvider>;
}

function AuthenticatedStack() {
  const {user, token, loading} = useAuth(); const router = useRouter(); const segments = useSegments(); const route = segments[0];
  useEffect(() => {
    if (loading) return;
    if (!token || !user) { if (route !== 'login') router.replace('/login'); return; }
    const accepted = user.terms_version === TERMS_VERSION && Boolean(user.terms_accepted_at);
    if (!accepted && route !== 'terms') router.replace('/terms');
    else if (accepted && (route === 'terms' || route === 'login')) router.replace('/(tabs)');
  }, [loading, token, user, route, router]);
  return <Stack screenOptions={{headerShown: false, contentStyle: {backgroundColor: colors.cream}}}/>;
}
