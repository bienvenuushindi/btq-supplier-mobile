import {useCallback, useState} from 'react';
import {Pressable, ScrollView, StyleSheet, Text, View} from 'react-native';
import {SafeAreaView} from 'react-native-safe-area-context';
import {useFocusEffect, useLocalSearchParams, useRouter} from 'expo-router';
import PageHeader from '@/components/page-header';
import {AppButton, Badge, Card, ErrorState, LoadingState} from '@/components/ui';
import {colors} from '@/constants/theme';
import {deleteProductDetail, endpoints, removeShopProduct} from '@/lib/api';
import {useApiData} from '@/hooks/use-api-data';
import {useFeedback} from '@/context/feedback-context';
import type {Product} from '@/types';
import {useAuth} from '@/context/auth-context';
import {isAdmin} from '@/lib/roles';

export default function ProductDetailScreen() {
  const {id} = useLocalSearchParams<{id: string}>();
  const router = useRouter();
  const {showFeedback} = useFeedback();
  const {user} = useAuth(); const admin = isAdmin(user);
  const result = useApiData<Product>(id ? endpoints.product(id) : null, {} as Product);
  const refreshProduct = result.refresh;
  useFocusEffect(useCallback(() => { if (result.data.id) void refreshProduct(); }, [refreshProduct, result.data.id]));
  const [confirmingRemoval, setConfirmingRemoval] = useState(false);
  const [confirmingVariantRemoval, setConfirmingVariantRemoval] = useState<string | null>(null);
  const [removing, setRemoving] = useState(false);
  const [removingVariant, setRemovingVariant] = useState(false);

  if (result.loading && !result.data.id) return <SafeAreaView style={styles.safe}><PageHeader title="Product detail" back/><LoadingState/></SafeAreaView>;
  if (result.error) return <SafeAreaView style={styles.safe}><PageHeader title="Product detail" back/><ErrorState message={result.error} retry={result.refresh}/></SafeAreaView>;

  const product = result.data;
  const details = product.product_details || [];
  const approval = product.approval_status || 'pending_review';
  const badge = approval === 'pending_review' ? {label: 'Pending approval', tone: 'amber' as const} : approval === 'rejected' ? {label: 'Rejected', tone: 'red' as const} : admin ? {label: 'Approved', tone: 'green' as const} : product.supplier_status === 'inactive' ? {label: 'Inactive', tone: 'gray' as const} : {label: 'In stock', tone: 'green' as const};

  const remove = async () => {
    if (!id || removing) return;
    setRemoving(true);
    try {
      await removeShopProduct(id);
      showFeedback('success', `${product.name} was removed from your catalog.`);
      router.replace('/products');
    } catch (value) {
      showFeedback('error', value instanceof Error ? value.message : 'Could not remove the product from your catalog.');
      setConfirmingRemoval(false);
    } finally { setRemoving(false); }
  };

  const removeVariant = async (detailId: string | number) => {
    if (!id || removingVariant) return;
    setRemovingVariant(true);
    try {
      await deleteProductDetail(id, detailId);
      showFeedback('success', 'The variant was deleted.');
      setConfirmingVariantRemoval(null);
      await result.refresh();
    } catch (value) {
      showFeedback('error', value instanceof Error ? value.message : 'Could not delete the variant.');
    } finally { setRemovingVariant(false); }
  };

  return <SafeAreaView style={styles.safe}><PageHeader title="Product detail" back/><ScrollView contentContainerStyle={styles.content}>
    <View style={styles.hero}><View style={styles.productImage}><Text style={{fontSize: 42}}>▦</Text></View><Text style={styles.name}>{product.name}</Text><Text style={styles.category}>{product.categories?.map((category) => category.name).filter(Boolean).join(', ') || 'Product'}</Text><Badge label={badge.label} tone={badge.tone}/></View>
    {admin && <AppButton label="Edit product" onPress={() => router.push(`/products/${id}/edit`)}/>} 
    <Card><Info label="Description" value={product.description || product.short_description || 'No description provided'}/><Info label="Approval" value={approval.replaceAll('_', ' ')}/><Info label="Catalog" value={(product.catalog_scope || 'private_catalog').replaceAll('_', ' ')}/><Info label="Variants" value={String(details.length)}/></Card>
    <View style={styles.sectionHead}><Text style={styles.section}>Variants ({details.length})</Text>{admin && <Pressable accessibilityRole="button" onPress={() => router.push(`/products/${id}/variants/create`)} style={styles.addVariant}><Text style={styles.addVariantText}>＋ Add variant</Text></Pressable>}</View>
    {details.map((detail) => { const prices = detail.shop_prices || []; const confirming = confirmingVariantRemoval === String(detail.id); return <Card key={String(detail.id)} style={styles.variantCard}>{confirming ? <View style={styles.variantConfirm}><Text style={[styles.confirmHelp, {flex: 1}]}>Delete {detail.size || 'this variant'} permanently?</Text><Pressable disabled={removingVariant} onPress={() => removeVariant(detail.id)} style={styles.variantRemoveConfirm}><Text style={styles.variantRemoveConfirmText}>{removingVariant ? 'Deleting…' : 'Delete'}</Text></Pressable><Pressable disabled={removingVariant} onPress={() => setConfirmingVariantRemoval(null)} style={styles.variantCancel}><Text style={styles.cancelText}>Cancel</Text></Pressable></View> : <View style={styles.variant}><Pressable accessibilityRole="button" accessibilityLabel={admin ? `Edit ${detail.size || 'variant'} details` : `Edit ${detail.size || 'variant'} pricing`} onPress={() => admin ? router.push(`/products/${id}/variants/${detail.id}/edit`) : router.push(`/products/${id}/pricing/${detail.id}`)} style={styles.variantContent}><View style={{flex: 1}}><View style={styles.variantHeading}><Text style={styles.variantName}>{detail.size || `Variant #${detail.id}`}</Text><Text style={styles.chevron}>›</Text></View>{product.expirable !== false && <Text style={[styles.expiry, expiryStyle(detail.expired_date)]}>Expires {formatDate(detail.expired_date)}</Text>}{admin ? <Text style={styles.price}>Tap to edit variant details</Text> : <><Text style={styles.priceHeading}>YOUR SHOP PRICES</Text>{prices.length ? <View style={styles.priceList}>{prices.map((price, index) => <View key={String(price.id || price.quantity_type || index)} style={styles.priceRow}><View style={styles.packBadge}><Text style={styles.packLabel}>{formatPackType(price.quantity_type)}</Text></View><Text style={styles.priceValue}>{String(price.currency || '').toUpperCase()} {price.price}</Text></View>)}</View> : <Text style={styles.noPrice}>No prices set · Tap to add pricing</Text>}</>}</View></Pressable>{detail.can_delete && <Pressable accessibilityRole="button" accessibilityLabel={`Delete ${detail.size || 'variant'}`} onPress={() => setConfirmingVariantRemoval(String(detail.id))} style={styles.variantRemove}><Text style={styles.variantRemoveText}>×</Text></Pressable>}</View>}</Card>; })}
    {!admin && <Card style={styles.dangerCard}>{confirmingRemoval ? <View style={styles.confirm}><Text style={styles.confirmTitle}>Remove this product?</Text><Text style={styles.confirmHelp}>All of this product’s market variants and prices will be removed from your shop catalog.</Text><View style={styles.confirmActions}><View style={styles.action}><AppButton label={removing ? 'Removing…' : 'Yes, remove'} onPress={remove} disabled={removing} variant="danger"/></View><Pressable disabled={removing} onPress={() => setConfirmingRemoval(false)} style={styles.cancel}><Text style={styles.cancelText}>Cancel</Text></Pressable></View></View> : <AppButton label="Remove from my catalog" onPress={() => setConfirmingRemoval(true)} variant="danger"/>}</Card>}
  </ScrollView></SafeAreaView>;
}

function Info({label, value}: {label: string; value: string}) { return <View style={styles.info}><Text style={styles.infoLabel}>{label}</Text><Text style={styles.infoValue}>{value}</Text></View>; }
function formatPackType(value?: string) { const label = (value || 'unit').toLowerCase(); return label === 'dozen' ? 'Dozen' : label === 'box' ? 'Box' : 'Unit'; }
function formatDate(value?: string) { if (!value) return 'date unknown'; const date = new Date(`${value}T00:00:00`); return Number.isNaN(date.getTime()) ? value : date.toLocaleDateString(undefined, {day: 'numeric', month: 'short', year: 'numeric'}); }
function expiryStyle(value?: string) {
  if (!value) return {color: colors.muted};
  const expiry = new Date(`${value}T00:00:00`);
  if (Number.isNaN(expiry.getTime())) return {color: colors.muted};
  const today = new Date(); today.setHours(0, 0, 0, 0);
  const warningDate = new Date(today); warningDate.setMonth(warningDate.getMonth() + 2);
  return {color: expiry <= today ? colors.red : expiry <= warningDate ? colors.amber : colors.pine};
}

const styles = StyleSheet.create({safe: {flex: 1, backgroundColor: colors.cream}, content: {padding: 16, gap: 12, paddingBottom: 30}, hero: {alignItems: 'center', gap: 7, paddingVertical: 12}, productImage: {width: 110, height: 110, borderRadius: 24, backgroundColor: colors.white, borderWidth: 1, borderColor: colors.line, alignItems: 'center', justifyContent: 'center'}, name: {fontSize: 23, fontWeight: '900', color: colors.ink, textAlign: 'center', marginTop: 6}, category: {fontSize: 12, color: colors.muted}, info: {paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: colors.line}, infoLabel: {fontSize: 11, color: colors.muted, marginBottom: 4}, infoValue: {fontSize: 14, color: colors.ink, fontWeight: '600', lineHeight: 20}, sectionHead: {flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 5}, section: {fontSize: 16, fontWeight: '900', color: colors.ink}, addVariant: {borderRadius: 11, backgroundColor: colors.mint, paddingHorizontal: 11, paddingVertical: 8}, addVariantText: {fontSize: 11, fontWeight: '900', color: colors.pine}, variantCard: {padding: 0, overflow: 'hidden'}, variant: {flexDirection: 'row', alignItems: 'stretch'}, variantContent: {flex: 1, minHeight: 72, padding: 16, flexDirection: 'row', alignItems: 'center'}, variantHeading: {flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between'}, variantName: {fontSize: 14, fontWeight: '800', color: colors.ink}, expiry: {fontSize: 12, lineHeight: 18, color: colors.amber, fontWeight: '700', marginTop: 4}, price: {fontSize: 12, lineHeight: 19, color: colors.muted, marginTop: 3}, priceHeading: {fontSize: 9, color: colors.muted, fontWeight: '800', letterSpacing: .8, marginTop: 12, marginBottom: 5}, priceList: {gap: 6}, priceRow: {minHeight: 35, paddingHorizontal: 9, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', backgroundColor: '#F5F7F4', borderRadius: 9}, packBadge: {minWidth: 50, alignItems: 'center', backgroundColor: colors.mint, borderRadius: 7, paddingHorizontal: 8, paddingVertical: 5}, packLabel: {fontSize: 10, color: colors.pine, fontWeight: '800'}, priceValue: {fontSize: 13, color: colors.ink, fontWeight: '900'}, noPrice: {fontSize: 12, lineHeight: 18, color: colors.muted, marginTop: 3}, chevron: {fontSize: 25, color: colors.muted}, variantRemove: {width: 48, alignItems: 'center', justifyContent: 'center', borderLeftWidth: 1, borderLeftColor: '#F2D0CE', backgroundColor: colors.redSoft}, variantRemoveText: {fontSize: 24, lineHeight: 26, fontWeight: '800', color: colors.red}, variantConfirm: {minHeight: 82, padding: 14, flexDirection: 'row', alignItems: 'center', gap: 8}, variantRemoveConfirm: {borderRadius: 10, backgroundColor: colors.redSoft, paddingHorizontal: 11, paddingVertical: 9}, variantRemoveConfirmText: {fontSize: 12, fontWeight: '900', color: colors.red}, variantCancel: {paddingHorizontal: 6, paddingVertical: 9}, dangerCard: {marginTop: 10, borderColor: '#F2B8B5'}, confirm: {gap: 8}, confirmTitle: {fontSize: 15, fontWeight: '900', color: colors.red}, confirmHelp: {fontSize: 12, lineHeight: 18, color: colors.muted}, confirmActions: {flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 4}, action: {flex: 1}, cancel: {minHeight: 48, paddingHorizontal: 16, justifyContent: 'center'}, cancelText: {fontSize: 13, fontWeight: '800', color: colors.muted}});
