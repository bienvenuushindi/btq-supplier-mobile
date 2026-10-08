import {Stack} from 'expo-router';
import {StatusBar} from 'expo-status-bar';
import {AuthProvider} from '@/context/auth-context';
import {FeedbackProvider} from '@/context/feedback-context';
import {colors} from '@/constants/theme';

export default function RootLayout() {
  return <FeedbackProvider><AuthProvider><StatusBar style="dark"/><Stack screenOptions={{headerShown: false, contentStyle: {backgroundColor: colors.cream}}}/></AuthProvider></FeedbackProvider>;
}
