import {useCallback, useState} from 'react';
import {FlatList, Modal, Pressable, ScrollView, StyleSheet, Text, TextInput, View} from 'react-native';
import {SafeAreaView} from 'react-native-safe-area-context';
import {useFocusEffect, useRouter} from 'expo-router';
import PageHeader from '@/components/page-header';
import CategoryChips from '@/components/category-chips';
import {EmptyState, ErrorState, LoadingState} from '@/components/ui';
import {colors} from '@/constants/theme';
import {apiRequest, endpoints} from '@/lib/api';
import {useApiData} from '@/hooks/use-api-data';
import {useAuth} from '@/context/auth-context';
import {isAdmin} from '@/lib/roles';
import type {Category} from '@/types';
import {useFeedback} from '@/context/feedback-context';

export default function CategoriesScreen() {
  const {user} = useAuth(); const admin = isAdmin(user); const router = useRouter();
  const {showFeedback} = useFeedback();
  const shop = useApiData<Category[]>(admin ? endpoints.categoryCatalog : endpoints.shopCategories, []);
  const catalog = useApiData<Category[]>(endpoints.categoryCatalog, []);
  const [editing, setEditing] = useState(false); const [query, setQuery] = useState(''); const [categoryId, setCategoryId] = useState(''); const [busy, setBusy] = useState<string | null>(null); const [error, setError] = useState('');
  const [formOpen, setFormOpen] = useState(false); const [categoryBeingEdited, setCategoryBeingEdited] = useState<Category | null>(null); const [name, setName] = useState(''); const [description, setDescription] = useState(''); const [active, setActive] = useState(true);
  const refresh = shop.refresh;
  useFocusEffect(useCallback(() => {void refresh();}, [refresh]));
  const selected = new Set(shop.data.map((category) => String(category.id)));
  const result = editing ? catalog : shop;
  const categories = result.data.filter((category) => (admin || category.active || selected.has(String(category.id))) && (!categoryId || String(category.id) === categoryId) && category.name.toLowerCase().includes(query.trim().toLowerCase()));
  const toggle = async (category: Category) => {
    setBusy(String(category.id)); setError('');
    try { await apiRequest(endpoints.shopCategory(category.id), {method: selected.has(String(category.id)) ? 'DELETE' : 'POST'}); await shop.refresh(); }
    catch (value) {setError(value instanceof Error ? value.message : 'Could not update categories');}
    finally {setBusy(null);}
  };
  const openCategoryForm = (category?: Category) => {
    setCategoryBeingEdited(category || null); setName(category?.name || ''); setDescription(category?.description || ''); setActive(category?.active ?? true); setError(''); setFormOpen(true);
  };
  const saveCategory = async () => {
    if (!name.trim() || !description.trim()) {setError('Enter a category name and description.'); return;}
    setBusy('form'); setError('');
    try {
      const url = categoryBeingEdited ? endpoints.category(categoryBeingEdited.id) : endpoints.categories;
      await apiRequest(url, {method: categoryBeingEdited ? 'PUT' : 'POST', body: JSON.stringify({category: {name: name.trim(), description: description.trim(), active}})});
      await Promise.all([shop.refresh(), catalog.refresh()]);
      setFormOpen(false); showFeedback('success', categoryBeingEdited ? 'Category updated.' : 'Category created.');
    } catch (value) {setError(value instanceof Error ? value.message : 'Could not save category.');}
    finally {setBusy(null);}
  };
  return <SafeAreaView style={styles.safe}>
    <PageHeader title={admin ? 'Categories' : 'Shop categories'} action={admin ? <Pressable onPress={() => openCategoryForm()} style={styles.button}><Text style={styles.buttonText}>＋ Add category</Text></Pressable> : <Pressable onPress={() => setEditing(!editing)} style={styles.button}><Text style={styles.buttonText}>{editing ? 'Done' : 'Edit categories'}</Text></Pressable>}/>
    <View style={styles.search}><TextInput accessibilityLabel="Search categories" value={query} onChangeText={setQuery} placeholder="Search categories…" style={styles.input}/></View>
    <CategoryChips categories={editing ? catalog.data : shop.data} value={categoryId} onChange={setCategoryId}/>
    {error ? <Text accessibilityRole="alert" style={styles.error}>{error}</Text> : null}
    {result.loading && !result.data.length ? <LoadingState/> : result.error ? <ErrorState message={result.error} retry={result.refresh}/> : <FlatList data={categories} keyExtractor={(item) => String(item.id)} refreshing={result.loading} onRefresh={result.refresh} contentContainerStyle={styles.list} ListEmptyComponent={<EmptyState title="No categories" message={editing ? 'No categories match your search.' : 'Use Edit categories to select categories for your shop.'}/>} renderItem={({item}) => <View style={styles.row}><Pressable style={{flex: 1}} onPress={() => router.push(`/categories/${item.id}`)}><Text style={styles.name}>{item.name}</Text><Text style={styles.meta}>{item.selected_variants_count ?? 0} selected variants · {item.market_variants_count ?? 0} market variants</Text></Pressable>{admin && <Pressable accessibilityRole="button" accessibilityLabel={`Edit ${item.name}`} onPress={() => openCategoryForm(item)} style={styles.button}><Text style={styles.buttonText}>Edit</Text></Pressable>}{editing && <Pressable disabled={busy !== null} onPress={() => toggle(item)} style={styles.button}><Text style={styles.buttonText}>{busy === String(item.id) ? 'Saving…' : selected.has(String(item.id)) ? 'Remove' : 'Add'}</Text></Pressable>}</View>}/>}
    <Modal visible={formOpen} animationType="slide" onRequestClose={() => setFormOpen(false)}><SafeAreaView style={styles.modalSafe}><View style={styles.modalHead}><View><Text style={styles.modalTitle}>{categoryBeingEdited ? 'Edit category' : 'Add category'}</Text><Text style={styles.meta}>Category names appear in product browsing.</Text></View><Pressable accessibilityRole="button" accessibilityLabel="Close" onPress={() => setFormOpen(false)} style={styles.close}><View style={styles.closeIcon}><View style={[styles.closeLine, {transform: [{rotate: '45deg'}]}]}/><View style={[styles.closeLine, {transform: [{rotate: '-45deg'}]}]}/></View></Pressable></View><ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={styles.form}>{error ? <Text accessibilityRole="alert" style={styles.error}>{error}</Text> : null}<Text style={styles.label}>Name</Text><TextInput value={name} onChangeText={setName} placeholder="e.g. Fresh produce" style={styles.field}/><Text style={styles.label}>Description</Text><TextInput value={description} onChangeText={setDescription} placeholder="Describe the products in this category" multiline style={[styles.field, styles.descriptionField]}/><Pressable accessibilityRole="switch" accessibilityState={{checked: active}} onPress={() => setActive(!active)} style={styles.activeRow}><View style={[styles.checkbox, active && styles.checkboxActive]}><Text style={styles.checkText}>{active ? '✓' : ''}</Text></View><View><Text style={styles.label}>Active</Text><Text style={styles.meta}>Active categories are available in supplier and product browsing.</Text></View></Pressable><Pressable disabled={busy === 'form'} onPress={saveCategory} style={[styles.save, busy === 'form' && styles.disabled]}><Text style={styles.saveText}>{busy === 'form' ? 'Saving…' : categoryBeingEdited ? 'Save changes' : 'Create category'}</Text></Pressable></ScrollView></SafeAreaView></Modal>
  </SafeAreaView>;
}
const styles = StyleSheet.create({safe: {flex: 1, backgroundColor: colors.cream}, search: {padding: 14, backgroundColor: colors.white}, input: {height: 44, borderRadius: 13, backgroundColor: '#F1F3F1', paddingHorizontal: 14, color: colors.ink}, list: {padding: 14, flexGrow: 1, backgroundColor: colors.white}, row: {flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 16, borderBottomWidth: 1, borderBottomColor: colors.line}, name: {fontWeight: '800', fontSize: 16, color: colors.ink}, meta: {fontSize: 11, color: colors.muted, marginTop: 4}, button: {borderRadius: 18, paddingHorizontal: 12, paddingVertical: 10, backgroundColor: colors.pine}, buttonText: {color: colors.white, fontWeight: '700', fontSize: 11}, error: {color: colors.red, padding: 14}, modalSafe: {flex: 1, backgroundColor: colors.cream}, modalHead: {padding: 18, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between'}, modalTitle: {fontSize: 21, fontWeight: '900', color: colors.ink}, close: {width: 40, height: 40, borderRadius: 20, backgroundColor: colors.white, alignItems: 'center', justifyContent: 'center'}, closeIcon: {width: 20, height: 20, alignItems: 'center', justifyContent: 'center'}, closeLine: {position: 'absolute', width: 18, height: 2, borderRadius: 1, backgroundColor: colors.ink}, form: {padding: 16, gap: 10}, label: {fontSize: 13, color: colors.ink, fontWeight: '800'}, field: {minHeight: 46, borderRadius: 12, borderWidth: 1, borderColor: colors.line, backgroundColor: colors.white, paddingHorizontal: 13, paddingVertical: 11, color: colors.ink}, descriptionField: {minHeight: 110, textAlignVertical: 'top'}, activeRow: {flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 8}, checkbox: {width: 22, height: 22, borderRadius: 6, borderWidth: 1, borderColor: colors.line, alignItems: 'center', justifyContent: 'center'}, checkboxActive: {backgroundColor: colors.pine, borderColor: colors.pine}, checkText: {fontSize: 13, color: colors.white, fontWeight: '900'}, save: {minHeight: 48, borderRadius: 12, backgroundColor: colors.pine, alignItems: 'center', justifyContent: 'center', marginTop: 6}, disabled: {opacity: 0.6}, saveText: {fontSize: 14, color: colors.white, fontWeight: '900'}});
