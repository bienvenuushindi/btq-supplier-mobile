import {useEffect, useState} from 'react';
import {FlatList, StyleSheet, Text, TextInput, View} from 'react-native';
import {useLocalSearchParams, useRouter} from 'expo-router';
import {SafeAreaView} from 'react-native-safe-area-context';
import PageHeader from '@/components/page-header';
import ListRow from '@/components/list-row';
import {EmptyState, ErrorState, LoadingState} from '@/components/ui';
import {colors} from '@/constants/theme';
import {useApiData} from '@/hooks/use-api-data';
import {endpoints, productImageUrl} from '@/lib/api';
import type {Product} from '@/types';

export default function ProductSearchScreen() {
  const params = useLocalSearchParams<{q?: string}>();
  const router = useRouter();
  const [query, setQuery] = useState(params.q || '');
  const [searchTerm, setSearchTerm] = useState(params.q?.trim() || '');
  useEffect(() => { const timer = setTimeout(() => setSearchTerm(query.trim()), 300); return () => clearTimeout(timer); }, [query]);
  const result = useApiData<Product[]>(searchTerm ? endpoints.productSearch(searchTerm) : null, []);
  return <SafeAreaView style={styles.safe}><PageHeader title="Search products" back/><View style={styles.search}><Text style={styles.icon}>⌕</Text><TextInput autoFocus value={query} onChangeText={setQuery} placeholder="Product name…" placeholderTextColor="#929C95" returnKeyType="search" style={styles.input}/>{query ? <Text accessibilityRole="button" onPress={() => setQuery('')} style={styles.clear}>×</Text> : null}</View>{!searchTerm ? <EmptyState title="Find a product" message="Enter a product name to search your catalog."/> : result.loading && !result.data.length ? <LoadingState/> : result.error ? <ErrorState message={result.error} retry={result.refresh}/> : <FlatList data={result.data} keyExtractor={(item) => String(item.id)} keyboardShouldPersistTaps="handled" contentContainerStyle={styles.list} ListEmptyComponent={<EmptyState title="No products found" message={`No results match “${searchTerm}”.`}/>} renderItem={({item}) => <ListRow title={item.name} subtitle={item.categories?.map((category) => category.name).filter(Boolean).join(', ') || `${item.product_details?.length || 0} variants`} image={productImageUrl(item.image_urls?.[0])} meta={item.short_description} onPress={() => router.push(`/products/${item.id}`)}/>}/>}</SafeAreaView>;
}
const styles = StyleSheet.create({safe: {flex: 1, backgroundColor: colors.cream}, search: {margin: 16, marginBottom: 4, height: 50, borderWidth: 1, borderColor: colors.line, backgroundColor: colors.white, borderRadius: 15, paddingHorizontal: 13, flexDirection: 'row', alignItems: 'center'}, icon: {fontSize: 22, color: colors.muted}, input: {flex: 1, height: 48, paddingHorizontal: 10, color: colors.ink, fontSize: 15}, clear: {fontSize: 24, color: colors.muted, paddingHorizontal: 6}, list: {paddingHorizontal: 16, paddingBottom: 24}});
