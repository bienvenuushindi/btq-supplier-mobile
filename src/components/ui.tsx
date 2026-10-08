import React, {PropsWithChildren} from 'react';
import {ActivityIndicator, Pressable, StyleSheet, Text, TextInput, TextInputProps, View} from 'react-native';
import {colors, shadow} from '@/constants/theme';

export function Screen({children}: PropsWithChildren) { return <View style={styles.screen}>{children}</View>; }
export function Card({children, style}: PropsWithChildren<{style?: any}>) { return <View style={[styles.card, style]}>{children}</View>; }
export function AppButton({label, onPress, disabled, variant = 'primary'}: {label: string; onPress: () => void; disabled?: boolean; variant?: 'primary' | 'soft' | 'danger'}) {
  return <Pressable disabled={disabled} onPress={onPress} style={({pressed}) => [styles.button, variant === 'soft' && styles.softButton, variant === 'danger' && styles.dangerButton, (pressed || disabled) && {opacity: .65}]}><Text style={[styles.buttonText, variant !== 'primary' && {color: variant === 'danger' ? colors.red : colors.pine}]}>{label}</Text></Pressable>;
}
export function Field(props: TextInputProps & {label: string}) { return <View style={{gap: 7}}><Text style={styles.label}>{props.label}</Text><TextInput placeholderTextColor="#9BA49E" {...props} style={[styles.field, props.style]}/></View>; }
export function Badge({label, tone = 'green'}: {label: string; tone?: 'green' | 'amber' | 'red' | 'blue' | 'gray'}) {
  const palette = {green: [colors.mint, colors.pine], amber: [colors.amberSoft, colors.amber], red: [colors.redSoft, colors.red], blue: [colors.blueSoft, colors.blue], gray: ['#EEF1EF', colors.muted]}[tone];
  return <View style={[styles.badge, {backgroundColor: palette[0]}]}><Text numberOfLines={1} style={[styles.badgeText, {color: palette[1]}]}>{label}</Text></View>;
}
export function EmptyState({title, message}: {title: string; message: string}) { return <View style={styles.empty}><Text style={{fontSize: 28}}>▧</Text><Text style={styles.emptyTitle}>{title}</Text><Text style={styles.emptyText}>{message}</Text></View>; }
export function LoadingState() { return <View style={styles.empty}><ActivityIndicator color={colors.pine}/><Text style={styles.emptyText}>Loading…</Text></View>; }
export function ErrorState({message, retry}: {message: string; retry: () => void}) { return <View style={styles.empty}><Text style={styles.emptyTitle}>Couldn’t load this page</Text><Text style={styles.emptyText}>{message}</Text><AppButton label="Try again" onPress={retry} variant="soft"/></View>; }

const styles = StyleSheet.create({
  screen: {flex: 1, backgroundColor: colors.cream},
  card: {backgroundColor: colors.white, borderRadius: 18, borderWidth: 1, borderColor: colors.line, padding: 16, ...shadow},
  button: {minHeight: 48, borderRadius: 14, backgroundColor: colors.pine, paddingHorizontal: 18, alignItems: 'center', justifyContent: 'center'},
  softButton: {backgroundColor: colors.mint}, dangerButton: {backgroundColor: colors.redSoft},
  buttonText: {color: colors.white, fontSize: 15, fontWeight: '700'},
  field: {height: 50, borderWidth: 1, borderColor: colors.line, backgroundColor: colors.white, borderRadius: 13, paddingHorizontal: 14, color: colors.ink, fontSize: 15},
  label: {fontSize: 13, color: colors.ink, fontWeight: '700'},
  badge: {alignSelf: 'flex-start', borderRadius: 999, paddingHorizontal: 9, paddingVertical: 5}, badgeText: {fontSize: 11, fontWeight: '700'},
  empty: {alignItems: 'center', justifyContent: 'center', gap: 9, paddingHorizontal: 28, paddingVertical: 44}, emptyTitle: {fontSize: 17, fontWeight: '800', color: colors.ink, textAlign: 'center'}, emptyText: {fontSize: 13, color: colors.muted, lineHeight: 20, textAlign: 'center'},
});
