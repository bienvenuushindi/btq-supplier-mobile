import {createElement, type CSSProperties} from 'react';
import {StyleSheet, Text, View} from 'react-native';
import {colors} from '@/constants/theme';

type Props = {label: string; value: string; onChange: (value: string) => void; minimumDate?: Date; maximumDate?: Date};
const formatDate = (date?: Date) => date ? `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}` : undefined;

export default function DateField({label, value, onChange, minimumDate, maximumDate}: Props) {
  return <View style={styles.wrapper}><Text style={styles.label}>{label}</Text>{createElement('input', {type: 'date', value, min: formatDate(minimumDate), max: formatDate(maximumDate), onChange: (event: {target: {value: string}}) => onChange(event.target.value), 'aria-label': label, style: inputStyle})}</View>;
}

const styles = StyleSheet.create({wrapper: {gap: 6}, label: {fontSize: 13, color: colors.ink, fontWeight: '700'}});
const inputStyle: CSSProperties = {height: 46, boxSizing: 'border-box', border: `1px solid ${colors.line}`, backgroundColor: colors.white, borderRadius: 12, padding: '0 13px', color: colors.ink, fontSize: 14, fontFamily: 'inherit'};
