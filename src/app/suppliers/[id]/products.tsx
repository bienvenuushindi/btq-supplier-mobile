import {useEffect, useState} from 'react';
import {FlatList, Pressable, StyleSheet, Text, TextInput, View} from 'react-native';
import {SafeAreaView} from 'react-native-safe-area-context';
import {useLocalSearchParams} from 'expo-router';
import PageHeader from '@/components/page-header';
import {Card, EmptyState, ErrorState, LoadingState} from '@/components/ui';
import {colors} from '@/constants/theme';
import {endpoints} from '@/lib/api';
import {useApiData} from '@/hooks/use-api-data';
import {usePaginatedApiData} from '@/hooks/use-paginated-api-data';
import type {Product, Supplier} from '@/types';

export default function SupplierProductsScreen() {
  const {id} = useLocalSearchParams<{id: string}>();
  const [query, setQuery] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const supplier = useApiData<Supplier>(id ? endpoints.supplier(id) : null, {} as Supplier);
  const products = usePaginatedApiData<Product>(endpoints.supplierProducts(id, searchTerm));
  const title = supplier.data.shop_name || supplier.data.name || 'Supplier products';
  useEffect(() => { const timer = setTimeout(() => setSearchTerm(query.trim()), 300); return () => clearTimeout(timer); }, [query]);

  return <SafeAreaView style={styles.safe}><PageHeader title={title} back/><View style={styles.search}><Text style={styles.searchIcon}>⌕</Text><TextInput value={query} onChangeText={setQuery} placeholder="Search this supplier’s products…" placeholderTextColor="#929C95" returnKeyType="search" style={styles.searchInput}/>{query ? <Pressable accessibilityRole="button" accessibilityLabel="Clear search" onPress={() => setQuery('')}><Text style={styles.clear}>×</Text></Pressable> : null}</View>{products.loading && !products.data.length ? <LoadingState/> : products.error ? <ErrorState message={products.error} retry={products.refresh}/> : <FlatList data={products.data} keyExtractor={(product) => String(product.id)} refreshing={products.loading} onRefresh={products.refresh} onEndReached={products.loadMore} onEndReachedThreshold={0.4} contentContainerStyle={styles.list} ListHeaderComponent={<Text style={styles.help}>{products.totalCount} product{products.totalCount === 1 ? '' : 's'} {searchTerm ? 'found' : 'available from this shop'}</Text>} ListEmptyComponent={<EmptyState title={searchTerm ? 'No products found' : 'No products available'} message={searchTerm ? `No products match “${searchTerm}”.` : 'This supplier has not added any active products to their shop yet.'}/>} renderItem={({item}) => <ProductCard product={item}/>}/>}</SafeAreaView>;
}

function ProductCard({product}: {product: Product}) {
  const variants = product.product_details || [];
  return <Card style={styles.card}><Text style={styles.name}>{product.name}</Text>{product.short_description ? <Text style={styles.description}>{product.short_description}</Text> : null}<View style={styles.variants}>{variants.map((variant) => <View key={String(variant.id)} style={styles.variant}><View style={styles.variantHead}><Text style={styles.variantName}>{variant.size || `Variant #${variant.id}`}</Text>{product.expirable !== false && <Text style={styles.expiry}>Expires {formatDate(variant.expired_date)}</Text>}</View><View style={styles.prices}>{(variant.shop_prices || []).length ? (variant.shop_prices || []).map((price, index) => <View key={String(price.id || price.quantity_type || index)} style={styles.price}><Text style={styles.priceType}>{String(price.quantity_type || 'unit').toUpperCase()}</Text><Text style={styles.priceValue}>{String(price.currency || '').toUpperCase()} {price.price}</Text></View>) : <Text style={styles.noPrice}>Price not provided</Text>}</View></View>)}</View></Card>;
}

function formatDate(value?: string) { if (!value) return 'date unknown'; const date = new Date(`${value}T00:00:00`); return Number.isNaN(date.getTime()) ? value : date.toLocaleDateString(undefined, {day: 'numeric', month: 'short', year: 'numeric'}); }

const styles = StyleSheet.create({safe: {flex: 1, backgroundColor: colors.cream}, search: {height: 48, margin: 14, marginBottom: 0, borderWidth: 1, borderColor: colors.line, borderRadius: 13, backgroundColor: colors.white, paddingHorizontal: 12, flexDirection: 'row', alignItems: 'center'}, searchIcon: {fontSize: 20, color: colors.muted}, searchInput: {flex: 1, height: 46, paddingHorizontal: 9, color: colors.ink}, clear: {fontSize: 22, color: colors.muted, paddingHorizontal: 4}, list: {padding: 16, gap: 12, flexGrow: 1}, help: {fontSize: 12, color: colors.muted, marginBottom: 2}, card: {gap: 8}, name: {fontSize: 16, color: colors.ink, fontWeight: '900'}, description: {fontSize: 12, lineHeight: 18, color: colors.muted}, variants: {gap: 7, borderTopWidth: 1, borderTopColor: colors.line, paddingTop: 9}, variant: {gap: 8, borderRadius: 10, backgroundColor: colors.cream, padding: 10}, variantHead: {flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10}, variantName: {flex: 1, fontSize: 12, color: colors.ink, fontWeight: '800'}, expiry: {fontSize: 11, color: colors.muted}, prices: {flexDirection: 'row', flexWrap: 'wrap', gap: 6}, price: {borderRadius: 8, backgroundColor: colors.white, paddingHorizontal: 9, paddingVertical: 6}, priceType: {fontSize: 8, color: colors.muted, fontWeight: '800'}, priceValue: {fontSize: 11, color: colors.pine, fontWeight: '900', marginTop: 2}, noPrice: {fontSize: 11, color: colors.muted}});
