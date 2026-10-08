import {useState} from 'react';
import {Platform, Pressable, StyleSheet, Text, View} from 'react-native';
import DateTimePicker, {DateTimePickerEvent} from '@react-native-community/datetimepicker';
import {colors} from '@/constants/theme';

type Props = {label: string; value: string; onChange: (value: string) => void; minimumDate?: Date; maximumDate?: Date};

const parseDate = (value: string) => {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!match) return new Date();
  const date = new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
  return Number.isNaN(date.getTime()) ? new Date() : date;
};

const formatDate = (date: Date) => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;

export default function DateField({label, value, onChange, minimumDate, maximumDate}: Props) {
  const [open, setOpen] = useState(false);
  const change = (event: DateTimePickerEvent, selected?: Date) => {
    if (Platform.OS === 'android') setOpen(false);
    if (event.type === 'set' && selected) onChange(formatDate(selected));
  };

  return <View style={styles.wrapper}><Text style={styles.label}>{label}</Text><Pressable accessibilityRole="button" accessibilityLabel={`${label}: ${value || 'not selected'}`} onPress={() => setOpen(true)} style={styles.field}><Text style={[styles.value, !value && styles.placeholder]}>{value || 'Select date'}</Text><Text style={styles.icon}>▣</Text></Pressable>{open && <View style={styles.picker}><DateTimePicker value={parseDate(value)} mode="date" display={Platform.OS === 'ios' ? 'spinner' : 'default'} onChange={change} minimumDate={minimumDate} maximumDate={maximumDate}/>{Platform.OS === 'ios' && <Pressable onPress={() => setOpen(false)} style={styles.done}><Text style={styles.doneText}>Done</Text></Pressable>}</View>}</View>;
}

const styles = StyleSheet.create({wrapper: {gap: 6}, label: {fontSize: 13, color: colors.ink, fontWeight: '700'}, field: {minHeight: 46, borderWidth: 1, borderColor: colors.line, backgroundColor: colors.white, borderRadius: 12, paddingHorizontal: 13, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between'}, value: {fontSize: 14, color: colors.ink}, placeholder: {color: colors.muted}, icon: {fontSize: 18, color: colors.pine}, picker: {borderWidth: 1, borderColor: colors.line, borderRadius: 12, overflow: 'hidden', backgroundColor: colors.white}, done: {alignSelf: 'flex-end', margin: 10, minHeight: 36, paddingHorizontal: 16, borderRadius: 10, backgroundColor: colors.pine, alignItems: 'center', justifyContent: 'center'}, doneText: {color: colors.white, fontWeight: '800'}});
