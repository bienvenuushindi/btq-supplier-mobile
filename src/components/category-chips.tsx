import {Pressable, ScrollView, StyleSheet, Text} from 'react-native';
import {colors} from '@/constants/theme';
import type {Category} from '@/types';
export default function CategoryChips({categories, value, onChange}: {categories: Category[]; value: string; onChange: (id: string) => void}) {
  return <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.row} style={styles.scroll}>
    {[{id: '', name: 'All categories'}, ...categories].map((category) => <Pressable key={category.id} accessibilityRole="button" accessibilityState={{selected: value === String(category.id)}} onPress={() => onChange(String(category.id))} style={[styles.chip, value === String(category.id) && styles.active]}><Text style={[styles.text, value === String(category.id) && styles.activeText]}>{category.name}</Text></Pressable>)}
  </ScrollView>;
}
const styles = StyleSheet.create({scroll: {flexGrow: 0, flexShrink: 0, backgroundColor: colors.white}, row: {gap: 8, paddingHorizontal: 14, paddingVertical: 10}, chip: {borderRadius: 20, paddingHorizontal: 14, paddingVertical: 9, backgroundColor: '#F1F3F1'}, active: {backgroundColor: colors.pine}, text: {fontSize: 12, fontWeight: '700', color: colors.ink}, activeText: {color: colors.white}});
