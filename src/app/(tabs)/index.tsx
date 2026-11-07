import {useCallback, useState} from 'react';
import {Pressable, RefreshControl, ScrollView, StyleSheet, Text, TextInput, View} from 'react-native';
import {useFocusEffect, useRouter} from 'expo-router';
import {SafeAreaView} from 'react-native-safe-area-context';
import PageHeader from '@/components/page-header';
import {Badge, Card, ErrorState, LoadingState} from '@/components/ui';
import {colors} from '@/constants/theme';
import {endpoints} from '@/lib/api';
import {useApiData} from '@/hooks/use-api-data';
import {useAuth} from '@/context/auth-context';
import type {Product, ProductDetail, ProductStats, Requisition, ShelfLifeStats, Supplier} from '@/types';

export default function Dashboard() {
  const {user} = useAuth();
  const router = useRouter();
  const [searchQuery, setSearchQuery] = useState('');
  const [searchFocused, setSearchFocused] = useState(false);
  const products = useApiData<Product[]>(endpoints.products, []);
  const requisitions = useApiData<Requisition[]>(endpoints.requisitions, []);
  const suppliers = useApiData<Supplier[]>(endpoints.suppliers, []);
  const stats = useApiData<ProductStats>(endpoints.productStats, {});
  const shelfLifeStats = useApiData<ShelfLifeStats>(endpoints.shelfLifeStats, {});
  const expiredItems = useApiData<ProductDetail[]>(endpoints.expired(10), []);
  const refreshProducts = products.refresh;
  const refreshRequisitions = requisitions.refresh;
  const refreshSuppliers = suppliers.refresh;
  const refreshStats = stats.refresh;
  const refreshExpiredItems = expiredItems.refresh;
  const refreshShelfLifeStats = shelfLifeStats.refresh;
  const loading = products.loading || requisitions.loading || suppliers.loading || expiredItems.loading || shelfLifeStats.loading;
  const error = products.error || requisitions.error || suppliers.error || expiredItems.error || shelfLifeStats.error;
  const refresh = useCallback(() => Promise.all([refreshProducts(), refreshRequisitions(), refreshSuppliers(), refreshStats(), refreshExpiredItems(), refreshShelfLifeStats()]), [refreshProducts, refreshRequisitions, refreshSuppliers, refreshStats, refreshExpiredItems, refreshShelfLifeStats]);
  useFocusEffect(useCallback(() => { void refresh(); }, [refresh]));
  const activeProducts = stats.data.active ?? products.data.length;
  const expiring = shelfLifeStats.data.expiring_soon ?? 0;
  const expired = shelfLifeStats.data.expired ?? expiredItems.data.length;
  const openSearch = () => router.push({pathname: '/product-search', params: searchQuery.trim() ? {q: searchQuery.trim()} : {}});
  const suggestions = searchQuery.trim() ? products.data.filter((product) => product.name.toLowerCase().includes(searchQuery.trim().toLowerCase())).slice(0, 5) : [];

  return <SafeAreaView style={styles.safe}>
    <PageHeader title="Dashboard" action={<Pressable accessibilityRole="button" accessibilityLabel="Search products" onPress={() => router.push('/product-search')} style={styles.headerSearch}><Text style={styles.headerSearchIcon}>⌕</Text></Pressable>}/>
    <ScrollView keyboardShouldPersistTaps="handled" refreshControl={<RefreshControl refreshing={loading} onRefresh={refresh} tintColor={colors.pine}/>} contentContainerStyle={styles.content}>
      <Card style={styles.welcome}><Text style={styles.eyebrow}>WELCOME BACK</Text><Text style={styles.name}>{user?.name || user?.supplier?.shop_name || 'Supplier'} 👋</Text><Text style={styles.muted}>Here’s what’s happening in your shop today.</Text></Card>
      <View style={styles.searchWrap}><View style={styles.searchBox}><Text style={styles.searchIcon}>⌕</Text><TextInput accessibilityLabel="Search your products" value={searchQuery} onChangeText={setSearchQuery} onFocus={() => setSearchFocused(true)} onBlur={() => setTimeout(() => setSearchFocused(false), 150)} onSubmitEditing={openSearch} returnKeyType="search" placeholder="Search your products…" placeholderTextColor="#929C95" style={styles.searchInput}/>{searchQuery ? <Pressable accessibilityRole="button" accessibilityLabel="Clear search" onPress={() => setSearchQuery('')}><Text style={styles.searchClear}>×</Text></Pressable> : null}<Pressable onPress={openSearch} style={styles.searchButton}><Text style={styles.searchButtonText}>Search</Text></Pressable></View>{searchFocused && searchQuery.trim() ? <View style={styles.suggestions}>{suggestions.length ? suggestions.map((product) => <Pressable key={String(product.id)} accessibilityRole="button" accessibilityLabel={`${product.name}, view product details and pricing`} onPress={() => { setSearchFocused(false); router.push(`/products/${product.id}`); }} style={({pressed}) => [styles.suggestion, pressed && styles.pressed]}><Text style={styles.suggestionTitle} numberOfLines={1}>{product.name}</Text><Text style={styles.suggestionMeta} numberOfLines={1}>{product.short_description || product.categories?.map((category) => category.name).filter(Boolean).join(', ') || 'Product details'}</Text>{(product.product_details || []).slice(0, 2).map((detail) => { const prices = detail.shop_prices || []; const priceText = prices.length ? prices.map((price) => `${price.quantity_type || 'unit'} · ${String(price.currency || '').toUpperCase()} ${price.price}`).join('  ') : 'Pricing not set'; return <Text key={String(detail.id)} style={styles.suggestionPrice} numberOfLines={1}>{detail.size || 'Variant'} · {priceText}</Text>; })}</Pressable>) : <Pressable accessibilityRole="button" onPress={openSearch} style={styles.suggestion}><Text style={styles.suggestionMeta}>Search all products for “{searchQuery.trim()}”</Text></Pressable>}</View> : null}</View>
      {loading && !products.data.length ? <LoadingState/> : error ? <ErrorState message={error} retry={refresh}/> : <>
        <View style={styles.grid}><Metric value={requisitions.data.filter((item) => !item.archived).length} label="Requisitions open" onPress={() => router.push('/requisitions')}/><Metric value={activeProducts} label="Products active" onPress={() => router.push('/products')}/><Metric value={suppliers.data.length} label="Suppliers" onPress={() => router.push('/suppliers')}/><Metric value={expiring} label="Expiring soon" tone={expiring ? 'amber' : 'green'} onPress={() => router.push('/expiring-soon')}/><Metric value={expired} label="Expired" tone={expired ? 'red' : 'green'} onPress={() => router.push({pathname: '/products', params: {filter: 'expired'}})}/></View>
        <View style={styles.sectionHead}><Text style={styles.sectionTitle}>Recent requisitions</Text>{requisitions.data.length > 4 && <Pressable onPress={() => router.push('/requisitions')}><Text style={styles.link}>View all</Text></Pressable>}</View>
        <Card style={styles.listCard}>{requisitions.data.slice(0, 4).map((item) => <Pressable key={String(item.id)} onPress={() => router.push(`/requisitions/${item.id}`)} style={({pressed}) => [styles.row, pressed && styles.pressed]}><View><Text style={styles.rowTitle}>REQ-{String(item.id).padStart(5, '0')}</Text><Text style={styles.rowMeta}>{item.date || 'No date'} · {item.count_products || 0} items</Text></View><View style={styles.rowRight}><Badge label={item.archived ? 'Processed' : 'Open'} tone={item.archived ? 'gray' : 'green'}/><Text style={styles.chevron}>›</Text></View></Pressable>)}</Card>
        <View style={styles.sectionHead}><Text style={styles.sectionTitle}>Expired products</Text>{expired > 10 && <Pressable onPress={() => router.push({pathname: '/products', params: {filter: 'expired'}})}><Text style={styles.link}>View more</Text></Pressable>}</View>
        <Card style={styles.listCard}>{expiredItems.data.length ? expiredItems.data.map((item) => <Pressable key={String(item.id)} onPress={() => item.product_id && router.push(`/products/${item.product_id}`)} style={({pressed}) => [styles.row, pressed && styles.pressed]}><View style={{flex: 1}}><Text style={styles.rowTitle}>{item.product_name || 'Product'} · {item.size || 'Variant'}</Text><Text style={styles.rowMeta}>Expired {formatExpiry(item.expired_date)}</Text></View><View style={styles.rowRight}><Badge label="Expired" tone="red"/><Text style={styles.chevron}>›</Text></View></Pressable>) : <View style={styles.empty}><Text style={styles.emptyTitle}>No expired products</Text><Text style={styles.rowMeta}>Products that have expired will appear here.</Text></View>}</Card>
      </>}
    </ScrollView>
  </SafeAreaView>;
}

function Metric({value, label, tone = 'green', onPress}: {value: number; label: string; tone?: 'green' | 'amber' | 'red'; onPress: () => void}) { return <Pressable accessibilityRole="button" accessibilityLabel={`${label}: ${value}`} onPress={onPress} style={({pressed}) => [styles.metricPressable, pressed && styles.pressed]}><Card style={styles.metric}><View style={styles.metricTop}><Text style={[styles.metricValue, tone === 'amber' && {color: colors.amber}, tone === 'red' && {color: colors.red}]}>{String(value).padStart(2, '0')}</Text><Text style={styles.metricArrow}>›</Text></View><Text style={styles.metricLabel}>{label}</Text></Card></Pressable>; }
function formatExpiry(value?: string) { if (!value) return 'date unknown'; const date = new Date(`${value}T00:00:00`); return Number.isNaN(date.getTime()) ? value : date.toLocaleDateString(undefined, {day: 'numeric', month: 'short', year: 'numeric'}); }

const styles = StyleSheet.create({
  safe: {flex: 1, backgroundColor: colors.cream}, content: {padding: 16, paddingBottom: 28, gap: 14}, welcome: {backgroundColor: '#F2F5EF'}, eyebrow: {fontSize: 10, color: colors.pine, fontWeight: '800', letterSpacing: 1.2}, name: {fontSize: 21, fontWeight: '900', color: colors.ink, marginTop: 5}, muted: {fontSize: 12, color: colors.muted, marginTop: 4},
  headerSearch: {width: 38, height: 38, borderRadius: 19, backgroundColor: colors.mint, alignItems: 'center', justifyContent: 'center'}, headerSearchIcon: {fontSize: 24, lineHeight: 26, color: colors.pine, fontWeight: '900'}, searchWrap: {zIndex: 2}, searchBox: {height: 50, backgroundColor: colors.white, borderWidth: 1, borderColor: colors.line, borderRadius: 15, flexDirection: 'row', alignItems: 'center', paddingLeft: 13}, searchIcon: {fontSize: 21, color: colors.muted}, searchInput: {flex: 1, height: 48, paddingHorizontal: 10, color: colors.ink}, searchClear: {fontSize: 23, color: colors.muted, paddingHorizontal: 6}, searchButton: {height: 38, marginRight: 6, paddingHorizontal: 14, borderRadius: 11, backgroundColor: colors.pine, alignItems: 'center', justifyContent: 'center'}, searchButtonText: {fontSize: 12, color: colors.white, fontWeight: '800'}, suggestions: {position: 'absolute', top: 54, left: 0, right: 0, backgroundColor: colors.white, borderWidth: 1, borderColor: colors.line, borderRadius: 13, overflow: 'hidden', elevation: 5, shadowColor: '#000', shadowOpacity: .1, shadowRadius: 8, shadowOffset: {width: 0, height: 4}}, suggestion: {minHeight: 52, paddingHorizontal: 14, paddingVertical: 9, justifyContent: 'center', borderBottomWidth: 1, borderBottomColor: colors.line}, suggestionTitle: {fontSize: 13, color: colors.ink, fontWeight: '800'}, suggestionMeta: {fontSize: 11, color: colors.muted}, suggestionPrice: {fontSize: 11, lineHeight: 16, color: colors.pine, fontWeight: '700', marginTop: 3},
  grid: {flexDirection: 'row', flexWrap: 'wrap', gap: 10}, metricPressable: {width: '47%', flexGrow: 1}, metric: {minHeight: 100, justifyContent: 'center'}, metricTop: {flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between'}, metricValue: {fontSize: 25, color: colors.pine, fontWeight: '900'}, metricArrow: {fontSize: 24, color: colors.muted}, metricLabel: {fontSize: 12, lineHeight: 17, color: colors.muted, marginTop: 5}, sectionHead: {flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 5}, sectionTitle: {fontSize: 16, color: colors.ink, fontWeight: '900'}, link: {fontSize: 12, color: colors.pine, fontWeight: '700', paddingVertical: 6}, listCard: {paddingVertical: 3}, row: {minHeight: 67, paddingHorizontal: 12, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', borderBottomWidth: 1, borderBottomColor: colors.line}, rowRight: {flexDirection: 'row', alignItems: 'center', gap: 8}, rowTitle: {fontSize: 13, color: colors.ink, fontWeight: '800'}, rowMeta: {fontSize: 11, color: colors.muted, marginTop: 4}, chevron: {fontSize: 21, color: colors.muted}, pressed: {opacity: .65}, empty: {padding: 18, alignItems: 'center'}, emptyTitle: {fontSize: 13, color: colors.ink, fontWeight: '800', marginBottom: 3},
});
