import {Pressable, StyleSheet, Text, View} from 'react-native';
import {colors} from '@/constants/theme';
import type {Category} from '@/types';

export default function CategorySelector({categories, selectedIds, onChange, emptyMessage = 'No categories are available.'}: {categories: Category[]; selectedIds: string[]; onChange: (ids: string[]) => void; emptyMessage?: string}) {
  const toggle = (id: string) => onChange(selectedIds.includes(id) ? selectedIds.filter((item) => item !== id) : [...selectedIds, id]);
  if (!categories.length) return <Text style={styles.empty}>{emptyMessage}</Text>;
  return <View style={styles.options}>{categories.map((category) => {
    const id = String(category.id); const selected = selectedIds.includes(id);
    return <Pressable key={id} accessibilityRole="checkbox" accessibilityState={{checked: selected}} onPress={() => toggle(id)} style={[styles.option, selected && styles.optionSelected]}><View style={[styles.check, selected && styles.checkSelected]}><Text style={styles.checkText}>{selected ? '✓' : ''}</Text></View><Text style={[styles.name, selected && styles.nameSelected]}>{category.name}</Text></Pressable>;
  })}</View>;
}

const styles = StyleSheet.create({options: {flexDirection: 'row', flexWrap: 'wrap', gap: 8}, option: {minHeight: 38, maxWidth: '100%', flexDirection: 'row', alignItems: 'center', gap: 7, borderWidth: 1, borderColor: colors.line, borderRadius: 20, backgroundColor: colors.white, paddingHorizontal: 10, paddingVertical: 7}, optionSelected: {borderColor: colors.pine, backgroundColor: colors.mint}, check: {width: 17, height: 17, borderRadius: 5, borderWidth: 1, borderColor: colors.line, alignItems: 'center', justifyContent: 'center'}, checkSelected: {backgroundColor: colors.pine, borderColor: colors.pine}, checkText: {fontSize: 11, fontWeight: '900', color: colors.white}, name: {fontSize: 11, fontWeight: '700', color: colors.ink}, nameSelected: {color: colors.pine}, empty: {fontSize: 12, color: colors.muted, lineHeight: 18}});
