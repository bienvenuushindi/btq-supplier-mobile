import {FlatList, Pressable, StyleSheet, Text, View} from 'react-native';
import {useRouter} from 'expo-router';
import {SafeAreaView} from 'react-native-safe-area-context';
import PageHeader from '@/components/page-header';
import {Badge, EmptyState, ErrorState, LoadingState} from '@/components/ui';
import {colors} from '@/constants/theme';
import {useApiData} from '@/hooks/use-api-data';
import {endpoints} from '@/lib/api';
import type {ProductDetail} from '@/types';

export default function ExpiringSoonScreen() {
  const router = useRouter();
  const result = useApiData<ProductDetail[]>(endpoints.expiringSoon(100), []);
  return <SafeAreaView style={styles.safe}>
    <PageHeader title="Expiring soon" back/>
    {result.loading && !result.data.length ? <LoadingState/> : result.error ? <ErrorState message={result.error} retry={result.refresh}/> : <FlatList data={result.data} keyExtractor={(item) => String(item.id)} refreshing={result.loading} onRefresh={result.refresh} contentContainerStyle={styles.list} ListHeaderComponent={<Text style={styles.help}>Items expiring within the next two months</Text>} ListEmptyComponent={<EmptyState title="Nothing expiring soon" message="Your expiring product variants will appear here."/>} renderItem={({item}) => <Pressable accessibilityRole="button" disabled={!item.product_id} onPress={() => item.product_id && router.push(`/products/${item.product_id}`)} style={({pressed}) => [styles.row, pressed && {opacity: .65}]}><View style={styles.icon}><Text>▦</Text></View><View style={{flex: 1}}><Text style={styles.name}>{item.product_name || 'Product'}</Text><Text style={styles.meta}>{item.size || 'Variant'} · Expires {formatExpiry(item.expired_date)}</Text></View><Badge label="Soon" tone="amber"/><Text style={styles.chevron}>›</Text></Pressable>}/>} 
  </SafeAreaView>;
}

function formatExpiry(value?: string) { if (!value) return 'date unknown'; const date = new Date(`${value}T00:00:00`); return Number.isNaN(date.getTime()) ? value : date.toLocaleDateString(undefined, {day: 'numeric', month: 'short', year: 'numeric'}); }
const styles = StyleSheet.create({safe: {flex: 1, backgroundColor: colors.cream}, list: {padding: 16, gap: 10, flexGrow: 1}, help: {fontSize: 12, color: colors.muted, marginBottom: 4}, row: {minHeight: 72, borderRadius: 16, backgroundColor: colors.white, borderWidth: 1, borderColor: colors.line, padding: 12, flexDirection: 'row', alignItems: 'center', gap: 11}, icon: {width: 42, height: 42, borderRadius: 11, backgroundColor: '#FFF3DA', alignItems: 'center', justifyContent: 'center'}, name: {fontSize: 14, fontWeight: '800', color: colors.ink}, meta: {fontSize: 11, color: colors.muted, marginTop: 4}, chevron: {fontSize: 21, color: colors.muted}});
