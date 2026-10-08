import {FlatList, Pressable, StyleSheet, Text, View} from 'react-native';
import {SafeAreaView} from 'react-native-safe-area-context';
import {useLocalSearchParams, useRouter} from 'expo-router';
import PageHeader from '@/components/page-header';
import {Card, EmptyState, ErrorState, LoadingState} from '@/components/ui';
import {colors} from '@/constants/theme';
import {endpoints} from '@/lib/api';
import {useApiData} from '@/hooks/use-api-data';
import type {Supplier} from '@/types';

export default function VariantSuppliersScreen() {
  const {detailId} = useLocalSearchParams<{detailId: string}>();
  const result = useApiData<Supplier[]>(detailId ? endpoints.productDetailSuppliers(detailId) : null, []);
  return <SafeAreaView style={styles.safe}><PageHeader title="Variant suppliers" back/>{result.loading && !result.data.length ? <LoadingState/> : result.error ? <ErrorState message={result.error} retry={result.refresh}/> : <FlatList data={result.data} keyExtractor={(supplier) => String(supplier.id)} contentContainerStyle={styles.list} ListEmptyComponent={<EmptyState title="No suppliers available" message="No active supplier currently sells this product variant."/>} renderItem={({item}) => <SupplierCard supplier={item}/>}/>}</SafeAreaView>;
}

function SupplierCard({supplier}: {supplier: Supplier}) {
  const router = useRouter();
  const prices = supplier.registered_prices || [];
  return <Card style={styles.card}><View style={styles.top}><View style={styles.avatar}>{supplier.image_urls?.[0] ? <Text style={styles.avatarText}>◉</Text> : <Text style={styles.avatarText}>{(supplier.shop_name || supplier.name || 'S').charAt(0).toUpperCase()}</Text>}</View><View style={{flex: 1}}><Text style={styles.name}>{supplier.shop_name || supplier.name || `Supplier #${supplier.id}`}</Text><Text style={styles.address}>{[supplier.address?.city, supplier.address?.country].filter(Boolean).join(', ') || 'Address not provided'}</Text>{supplier.address?.tel1 ? <Text style={styles.phone}>{supplier.address.tel1}</Text> : null}</View></View><View style={styles.prices}>{prices.length ? prices.map((price, index) => <View key={String(price.id || price.quantity_type || index)} style={styles.price}><Text style={styles.priceType}>{(price.quantity_type || 'unit').toUpperCase()}</Text><Text style={styles.priceValue}>{String(price.currency || '').toUpperCase()} {price.price}</Text></View>) : <Text style={styles.noPrices}>Pricing not provided</Text>}</View><Pressable accessibilityRole="button" onPress={() => router.push(`/suppliers/${supplier.id}/products`)} style={styles.productsButton}><Text style={styles.productsButtonText}>View this supplier’s products</Text></Pressable></Card>;
}

const styles = StyleSheet.create({safe: {flex: 1, backgroundColor: colors.cream}, list: {padding: 16, gap: 12, flexGrow: 1}, card: {gap: 12}, top: {flexDirection: 'row', alignItems: 'center', gap: 12}, avatar: {width: 48, height: 48, borderRadius: 14, backgroundColor: colors.mint, alignItems: 'center', justifyContent: 'center'}, avatarText: {fontSize: 18, fontWeight: '900', color: colors.pine}, name: {fontSize: 15, fontWeight: '900', color: colors.ink}, address: {fontSize: 11, color: colors.muted, marginTop: 3}, phone: {fontSize: 11, color: colors.pine, fontWeight: '700', marginTop: 3}, prices: {flexDirection: 'row', flexWrap: 'wrap', gap: 7, borderTopWidth: 1, borderTopColor: colors.line, paddingTop: 10}, price: {borderRadius: 10, backgroundColor: colors.cream, paddingHorizontal: 10, paddingVertical: 7}, priceType: {fontSize: 9, color: colors.muted, fontWeight: '800'}, priceValue: {fontSize: 12, color: colors.ink, fontWeight: '900', marginTop: 2}, noPrices: {fontSize: 12, color: colors.muted}, productsButton: {minHeight: 42, borderRadius: 11, backgroundColor: colors.mint, alignItems: 'center', justifyContent: 'center'}, productsButtonText: {fontSize: 12, color: colors.pine, fontWeight: '900'}});
