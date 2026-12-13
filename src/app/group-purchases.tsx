import {FlatList, Pressable, StyleSheet, Text, View} from 'react-native';
import {SafeAreaView} from 'react-native-safe-area-context';
import {useFocusEffect, useRouter} from 'expo-router';
import {useCallback, useState} from 'react';
import PageHeader from '@/components/page-header';
import {Card, EmptyState, ErrorState, LoadingState} from '@/components/ui';
import {colors} from '@/constants/theme';
import {apiRequest, endpoints} from '@/lib/api';
import {useApiData} from '@/hooks/use-api-data';
import type {GroupPurchase} from '@/types';
import {useAuth} from '@/context/auth-context';
import {useFeedback} from '@/context/feedback-context';
import {isAdmin, userRole} from '@/lib/roles';

export default function GroupPurchasesScreen() {
  const router = useRouter();
  const {user} = useAuth();
  const {showFeedback} = useFeedback();
  const [orderingId, setOrderingId] = useState<string | null>(null);
  const result = useApiData<GroupPurchase[]>(endpoints.groupPurchases, []);
  const canMarkOrdered = isAdmin(user) || userRole(user) === 'supplier';
  useFocusEffect(useCallback(() => { void result.refresh(); }, [result.refresh]));

  const markOrdered = async (group: GroupPurchase) => {
    setOrderingId(String(group.id));
    try {
      await apiRequest(endpoints.groupPurchase(group.id), {method: 'PATCH', body: JSON.stringify({group_purchase: {status: 'ordered'}})});
      await result.refresh();
      showFeedback('success', 'Group purchase marked as ordered.');
    } catch (error) {
      showFeedback('error', error instanceof Error ? error.message : 'Could not update the group purchase.');
    } finally {
      setOrderingId(null);
    }
  };

  return <SafeAreaView style={styles.safe}>
    <PageHeader title="Group purchases" back action={<Pressable accessibilityRole="button" onPress={() => result.refresh()} style={styles.refresh}><Text style={styles.refreshText}>Refresh</Text></Pressable>}/>
    <View style={styles.intro}><Text style={styles.introTitle}>Buy together, reach better pack prices</Text><Text style={styles.introCopy}>Pending orders for the same product and supplier add up here across retailers.</Text></View>
    {result.loading && !result.data.length ? <LoadingState/> : result.error ? <ErrorState message={result.error} retry={result.refresh}/> : <FlatList data={result.data} keyExtractor={(group) => String(group.id)} refreshing={result.loading} onRefresh={result.refresh} contentContainerStyle={styles.list} ListEmptyComponent={<EmptyState title="No shared purchases yet" message="Choose the same supplier for a pending requisition item to start a group."/>} renderItem={({item}) => <GroupCard group={item} canMarkOrdered={canMarkOrdered} ordering={orderingId === String(item.id)} onMarkOrdered={() => markOrdered(item)}/>}/>}
  </SafeAreaView>;
}

function GroupCard({group, canMarkOrdered, ordering, onMarkOrdered}: {group: GroupPurchase; canMarkOrdered: boolean; ordering: boolean; onMarkOrdered: () => void}) {
  const target = group.next_pack_units;
  const progress = target ? Math.min(group.total_base_units / target, 1) : 1;
  const qualified = Boolean(group.qualified_quantity_type && group.qualified_pack_count > 0);

  return <Card style={styles.card}>
    <View style={styles.cardHead}><View style={{flex: 1}}><Text style={styles.product}>{group.product_name || 'Product'}{group.product_size ? ` · ${group.product_size}` : ''}</Text><Text style={styles.supplier}>Supplier: {group.supplier_name || 'Selected supplier'}</Text></View><View style={[styles.pill, qualified ? styles.pillReady : styles.pillOpen]}><Text style={[styles.pillText, qualified ? styles.pillReadyText : styles.pillOpenText]}>{qualified ? `${group.qualified_quantity_type} price reached` : 'Building group'}</Text></View></View>
    <View style={styles.totalRow}><Text style={styles.total}>{group.total_base_units} units combined</Text><Text style={styles.shops}>{group.shops_count} shop{group.shops_count === 1 ? '' : 's'}</Text></View>
    {qualified ? <Text style={styles.progressCopy}>{group.qualified_pack_count} × {group.qualified_quantity_type} pack{group.qualified_pack_count === 1 ? '' : 's'} reached</Text> : null}
    {target ? <><View style={styles.progressTrack}><View style={[styles.progressFill, {width: `${Math.round(progress * 100)}%`}]}/></View><Text style={styles.progressCopy}>{group.total_base_units} / {target} units to the next {group.next_quantity_type} price</Text></> : !qualified ? <Text style={styles.progressCopy}>Waiting for pack quantity or supplier pricing details.</Text> : null}
    <View style={styles.ordersHead}><Text style={styles.ordersTitle}>Retailer orders</Text><Pressable onPress={() => router.push('/requisitions')}><Text style={styles.link}>My requisitions</Text></Pressable></View>
    {group.orders.map((order) => <View key={String(order.requisition_item_id)} style={styles.order}><Text style={styles.shopName}>{order.shop_name}</Text><Text style={styles.orderQty}>{order.quantity} {order.quantity_type || 'units'} · {order.base_units} units</Text></View>)}
    {canMarkOrdered ? <Pressable accessibilityRole="button" disabled={ordering} onPress={onMarkOrdered} style={[styles.orderButton, ordering && {opacity: 0.6}]}><Text style={styles.orderButtonText}>{ordering ? 'Updating…' : 'Mark supplier order placed'}</Text></Pressable> : null}
  </Card>;
}

const styles = StyleSheet.create({
  safe: {flex: 1, backgroundColor: colors.cream},
  intro: {paddingHorizontal: 16, paddingTop: 16, paddingBottom: 8, gap: 4},
  introTitle: {fontSize: 16, fontWeight: '900', color: colors.ink},
  introCopy: {fontSize: 12, lineHeight: 17, color: colors.muted},
  refresh: {paddingHorizontal: 10, paddingVertical: 8, borderRadius: 12, backgroundColor: colors.mint},
  refreshText: {fontSize: 11, fontWeight: '800', color: colors.pine},
  list: {padding: 14, paddingBottom: 28, gap: 10, flexGrow: 1},
  card: {gap: 10},
  cardHead: {flexDirection: 'row', alignItems: 'flex-start', gap: 8},
  product: {fontSize: 15, lineHeight: 20, fontWeight: '900', color: colors.ink},
  supplier: {fontSize: 11, color: colors.muted, marginTop: 3},
  pill: {borderRadius: 20, paddingHorizontal: 9, paddingVertical: 6},
  pillReady: {backgroundColor: '#E3F4EB'},
  pillOpen: {backgroundColor: '#FFF2D9'},
  pillText: {fontSize: 10, fontWeight: '800', textTransform: 'capitalize'},
  pillReadyText: {color: colors.pine},
  pillOpenText: {color: '#9A5B00'},
  totalRow: {flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between'},
  total: {fontSize: 14, fontWeight: '900', color: colors.ink},
  shops: {fontSize: 11, fontWeight: '700', color: colors.muted},
  progressTrack: {height: 7, borderRadius: 5, backgroundColor: '#E9ECE9', overflow: 'hidden'},
  progressFill: {height: 7, borderRadius: 5, backgroundColor: colors.amber},
  progressCopy: {fontSize: 11, color: colors.muted},
  ordersHead: {flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 3},
  ordersTitle: {fontSize: 12, fontWeight: '900', color: colors.ink},
  link: {fontSize: 11, fontWeight: '800', color: colors.pine},
  order: {flexDirection: 'row', justifyContent: 'space-between', gap: 8, borderTopWidth: 1, borderTopColor: colors.line, paddingTop: 8},
  shopName: {flex: 1, fontSize: 11, color: colors.ink, fontWeight: '700'},
  orderQty: {fontSize: 11, color: colors.muted},
  orderButton: {minHeight: 42, borderRadius: 12, backgroundColor: colors.pine, alignItems: 'center', justifyContent: 'center', marginTop: 4},
  orderButtonText: {fontSize: 12, color: colors.white, fontWeight: '900'},
});
