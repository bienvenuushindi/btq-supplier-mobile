import React, {createContext, PropsWithChildren, useCallback, useContext, useRef, useState} from 'react';
import {Pressable, StyleSheet, Text, View} from 'react-native';
import {colors, shadow} from '@/constants/theme';

type FeedbackTone = 'success' | 'error';
type Feedback = {tone: FeedbackTone; message: string};
type FeedbackValue = {showFeedback: (tone: FeedbackTone, message: string) => void};

const FeedbackContext = createContext<FeedbackValue | null>(null);

export function FeedbackProvider({children}: PropsWithChildren) {
  const [feedback, setFeedback] = useState<Feedback | null>(null);
  const timeout = useRef<ReturnType<typeof setTimeout> | null>(null);
  const dismiss = useCallback(() => {
    if (timeout.current) clearTimeout(timeout.current);
    timeout.current = null;
    setFeedback(null);
  }, []);
  const showFeedback = useCallback((tone: FeedbackTone, message: string) => {
    if (timeout.current) clearTimeout(timeout.current);
    setFeedback({tone, message});
    timeout.current = setTimeout(() => { setFeedback(null); timeout.current = null; }, 5000);
  }, []);

  return <FeedbackContext.Provider value={{showFeedback}}><View style={styles.root}>{children}{feedback ? <View accessibilityRole="alert" accessibilityLiveRegion="polite" style={[styles.banner, feedback.tone === 'success' ? styles.success : styles.error]}><Text style={[styles.message, feedback.tone === 'success' ? styles.successText : styles.errorText]}>{feedback.message}</Text><Pressable accessibilityRole="button" accessibilityLabel="Dismiss message" onPress={dismiss}><Text style={[styles.close, feedback.tone === 'success' ? styles.successText : styles.errorText]}>×</Text></Pressable></View> : null}</View></FeedbackContext.Provider>;
}

export function useFeedback() {
  const value = useContext(FeedbackContext);
  if (!value) throw new Error('useFeedback must be used inside FeedbackProvider');
  return value;
}

const styles = StyleSheet.create({root: {flex: 1}, banner: {position: 'absolute', zIndex: 1000, top: 14, left: 14, right: 14, minHeight: 50, borderWidth: 1, borderRadius: 14, paddingHorizontal: 14, paddingVertical: 11, flexDirection: 'row', alignItems: 'center', gap: 10, ...shadow}, success: {backgroundColor: '#E3F4EB', borderColor: '#A8D5BE'}, error: {backgroundColor: colors.redSoft, borderColor: '#F2B8B5'}, message: {flex: 1, fontSize: 13, lineHeight: 18, fontWeight: '800'}, successText: {color: colors.pine}, errorText: {color: colors.red}, close: {fontSize: 22, lineHeight: 24, fontWeight: '800', paddingHorizontal: 3}});
