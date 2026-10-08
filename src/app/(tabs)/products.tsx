import {useCallback, useEffect, useMemo, useState} from 'react';
import {ActivityIndicator, FlatList, Pressable, StyleSheet, Text, TextInput, View} from 'react-native';
import {SafeAreaView} from 'react-native-safe-area-context';
import {useFocusEffect, useLocalSearchParams, useRouter} from 'expo-router';
import PageHeader from '@/components/page-header';
import ListRow from '@/components/list-row';
import {EmptyState, ErrorState, LoadingState} from '@/components/ui';
import {colors} from '@/constants/theme';
import {endpoints, productImageUrl} from '@/lib/api';
import {useApiData} from '@/hooks/use-api-data';
import {usePaginatedApiData} from '@/hooks/use-paginated-api-data';
import type {Product, ProductDetail, ShelfLifeStats} from '@/types';
import {useAuth} from '@/context/auth-context';
import {isAdmin} from '@/lib/roles';

type Filter = 'all' | 'expiring' | 'expired';
type ProductRow = {key: string; productId: string | number; title: string; subtitle: string; image?: string; badge: string; badgeTone: 'green' | 'gray' | 'amber' | 'red'; meta: string};

export default function ProductsScreen() {
  const params = useLocalSearchParams<{filter?: string}>();
  const {user} = useAuth();
  const admin = isAdmin(user);
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<Filter>('all');
  const router = useRouter();
  const products = usePaginatedApiData<Product>(endpoints.products);
  const expiring = usePaginatedApiData<ProductDetail>(endpoints.expiringSoon());
  const expired = usePaginatedApiData<ProductDetail>(endpoints.expired());
  const shelfStats = useApiData<ShelfLifeStats>(endpoints.shelfLifeStats, {});
  const refreshProducts = products.refresh;
  const refreshExpiring = expiring.refresh;
  const refreshExpired = expired.refresh;
  const refreshShelfStats = shelfStats.refresh;

  useFocusEffect(useCallback(() => {
    void Promise.all([refreshProducts(), refreshExpiring(), refreshExpired(), refreshShelfStats()]);
  }, [refreshProducts, refreshExpiring, refreshExpired, refreshShelfStats]));

  useEffect(() => {
    if (params.filter !== 'all' && params.filter !== 'expiring' && params.filter !== 'expired') return;
    const timer = setTimeout(() => setFilter(params.filter as Filter), 0);
    return () => clearTimeout(timer);
  }, [params.filter]);

  const allRows = useMemo<ProductRow[]>(() => products.data.map((product) => {
    const details = product.product_details || [];
    const prices = details.flatMap((detail) => detail.shop_prices || []);
    const approval = product.approval_status || 'pending_review';
    return {key: `product-${product.id}`, productId: product.id, title: product.name, subtitle: product.categories?.map((category) => category.name).filter(Boolean).join(', ') || `${details.length} variants`, image: productImageUrl(product.image_urls?.[0]), badge: approval === 'pending_review' ? 'Pending approval' : approval === 'rejected' ? 'Rejected' : admin ? 'Approved' : product.supplier_status === 'inactive' ? 'Inactive' : 'In stock', badgeTone: approval === 'pending_review' ? 'amber' : approval === 'rejected' ? 'red' : product.supplier_status === 'inactive' ? 'gray' : 'green', meta: admin ? `${details.length} variant${details.length === 1 ? '' : 's'}` : prices[0] ? `${String(prices[0].currency || '').toUpperCase()} ${prices[0].price}` : 'Pricing not set'};
  }), [admin, products.data]);
  const detailRows = (details: ProductDetail[], isExpired: boolean): ProductRow[] => details.map((detail) => ({key: `detail-${detail.id}`, productId: detail.product_id || '', title: detail.product_name || 'Product', subtitle: detail.size || `Variant #${detail.id}`, image: productImageUrl(detail.image_urls?.[0]), badge: isExpired ? 'Expired' : 'Expiring soon', badgeTone: isExpired ? 'red' : 'amber', meta: `${isExpired ? 'Expired' : 'Expires'} ${formatDate(detail.expired_date)}`}));
  const expiringRows = detailRows(expiring.data, false);
  const expiredRows = detailRows(expired.data, true);
  const searchQuery = query.trim().toLowerCase();
  const matchingRows = (source: ProductRow[]) => searchQuery ? source.filter((row) => `${row.title} ${row.subtitle}`.toLowerCase().includes(searchQuery)) : source;
  const matchingAllRows = matchingRows(allRows);
  const matchingExpiringRows = matchingRows(expiringRows);
  const matchingExpiredRows = matchingRows(expiredRows);
  const rows = filter === 'all' ? matchingAllRows : filter === 'expiring' ? matchingExpiringRows : matchingExpiredRows;
  const activeResult = filter === 'all' ? products : filter === 'expiring' ? expiring : expired;
  const filters: {key: Filter; label: string; count: number}[] = [
    {key: 'all', label: 'Valid', count: searchQuery ? matchingAllRows.length : products.totalCount},
    {key: 'expiring', label: 'Expiring soon', count: searchQuery ? matchingExpiringRows.length : shelfStats.data.expiring_soon ?? expiring.data.length},
    {key: 'expired', label: 'Expired', count: searchQuery ? matchingExpiredRows.length : shelfStats.data.expired ?? expired.data.length},
  ];

  return <SafeAreaView style={styles.safe}>
    <PageHeader title={admin ? 'Manage products' : 'Products'} action={<View style={styles.headerActions}><Pressable accessibilityRole="button" accessibilityLabel="Create product" onPress={() => router.push('/products/create')} style={styles.create}><Text style={styles.createText}>＋ Create</Text></Pressable>{!admin && <Pressable accessibilityRole="button" accessibilityLabel="Add products from market" onPress={() => router.push('/market')} style={styles.add}><Text style={styles.addText}>Market</Text></Pressable>}</View>}/>
    <View style={styles.controls}><View style={styles.search}><Text style={styles.searchIcon}>⌕</Text><TextInput value={query} onChangeText={setQuery} placeholder="Search products…" placeholderTextColor="#929C95" style={styles.input}/>{query ? <Text accessibilityRole="button" onPress={() => setQuery('')} style={styles.clear}>×</Text> : null}</View><View style={styles.filters}>{filters.map((item) => { const active = filter === item.key; return <Pressable key={item.key} onPress={() => setFilter(item.key)} style={[styles.filter, active && styles.filterActive]}><Text style={[styles.filterText, active && styles.filterTextActive]}>{item.label} {item.count}</Text></Pressable>; })}</View></View>
    {activeResult.loading && !activeResult.data.length ? <LoadingState/> : activeResult.error ? <ErrorState message={activeResult.error} retry={activeResult.refresh}/> : <FlatList data={rows} keyExtractor={(item) => item.key} refreshing={activeResult.loading} onRefresh={() => Promise.all([activeResult.refresh(), shelfStats.refresh()])} onEndReached={activeResult.loadMore} onEndReachedThreshold={0.4} contentContainerStyle={styles.list} ListFooterComponent={activeResult.loadingMore ? <ActivityIndicator color={colors.pine} style={styles.loadMore}/> : activeResult.hasMore ? <Pressable accessibilityRole="button" accessibilityLabel="Load more products" onPress={activeResult.loadMore} style={({pressed}) => [styles.loadMoreButton, pressed && {opacity: .65}]}><Text style={styles.loadMoreText}>Load more</Text><Text style={styles.loadMoreCount}>{activeResult.totalCount - activeResult.data.length} remaining</Text></Pressable> : null} ListEmptyComponent={<EmptyState title="No products found" message={filter === 'all' ? (searchQuery ? 'No valid products match this search.' : 'Add products from the market to start your shop catalog.') : `No ${filter === 'expiring' ? 'expiring' : 'expired'} products match this search.`}/>} renderItem={({item}) => <ListRow title={item.title} subtitle={item.subtitle} image={item.image} badge={item.badge} badgeTone={item.badgeTone} meta={item.meta} onPress={() => item.productId && router.push(`/products/${item.productId}`)}/>}/>} 
  </SafeAreaView>;
}

function formatDate(value?: string) { if (!value) return 'date unknown'; const date = new Date(`${value}T00:00:00`); return Number.isNaN(date.getTime()) ? value : date.toLocaleDateString(undefined, {day: 'numeric', month: 'short', year: 'numeric'}); }
const styles = StyleSheet.create({safe: {flex: 1, backgroundColor: colors.cream}, controls: {padding: 14, gap: 11, backgroundColor: colors.white}, search: {height: 44, borderRadius: 13, backgroundColor: '#F1F3F1', paddingHorizontal: 12, flexDirection: 'row', alignItems: 'center'}, searchIcon: {fontSize: 20, color: colors.muted}, input: {flex: 1, height: 44, paddingHorizontal: 9, color: colors.ink}, clear: {fontSize: 22, color: colors.muted, paddingHorizontal: 4}, filters: {flexDirection: 'row', gap: 7}, filter: {flex: 1, minHeight: 36, paddingHorizontal: 8, borderRadius: 10, backgroundColor: '#F1F3F1', alignItems: 'center', justifyContent: 'center'}, filterActive: {backgroundColor: colors.pine}, filterText: {fontSize: 10, color: colors.muted, fontWeight: '800', textAlign: 'center'}, filterTextActive: {color: colors.white}, list: {paddingHorizontal: 16, paddingBottom: 24, backgroundColor: colors.white, flexGrow: 1}, loadMore: {paddingVertical: 18}, loadMoreButton: {marginVertical: 14, minHeight: 48, borderWidth: 1, borderColor: colors.pine, borderRadius: 13, alignItems: 'center', justifyContent: 'center'}, loadMoreText: {fontSize: 13, fontWeight: '900', color: colors.pine}, loadMoreCount: {fontSize: 10, color: colors.muted, marginTop: 2}, headerActions: {flexDirection: 'row', gap: 6}, create: {height: 36, borderRadius: 18, paddingHorizontal: 11, backgroundColor: colors.mint, alignItems: 'center', justifyContent: 'center'}, createText: {fontSize: 11, color: colors.pine, fontWeight: '900'}, add: {height: 36, borderRadius: 18, paddingHorizontal: 12, backgroundColor: colors.pine, alignItems: 'center', justifyContent: 'center'}, addText: {fontSize: 11, color: colors.white, fontWeight: '900'}});
