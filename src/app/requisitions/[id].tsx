import {useEffect, useMemo, useState} from 'react';
import {Modal, Pressable, ScrollView, StyleSheet, Text, TextInput, View} from 'react-native';
import {SafeAreaView} from 'react-native-safe-area-context';
import {useLocalSearchParams} from 'expo-router';
import PageHeader from '@/components/page-header';
import {AppButton, Badge, Card, EmptyState, ErrorState, LoadingState} from '@/components/ui';
import {colors} from '@/constants/theme';
import {addRequisitionItems, endpoints, removeRequisitionItem, updateRequisitionItem, updateRequisitionStatus} from '@/lib/api';
import {useApiData} from '@/hooks/use-api-data';
import {useFeedback} from '@/context/feedback-context';
import type {Product, Requisition, RequisitionItem, Supplier} from '@/types';
import DateField from '@/components/date-field';

type EditValues = {price: string; quantity: string; quantity_type: string; currency: string; status: boolean; note: string; expired_date: string; supplier_id: string};

export default function RequisitionDetailScreen() {
  const {id} = useLocalSearchParams<{id: string}>();
  const {showFeedback} = useFeedback();
  const result = useApiData<Requisition>(id ? endpoints.requisition(id) : null, {} as Requisition);
  const products = useApiData<Product[]>(endpoints.products, []);
  const suppliers = useApiData<Supplier[]>(endpoints.suppliers, []);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [selected, setSelected] = useState<Record<string, boolean>>({});
  const [saving, setSaving] = useState(false);
  const [removingId, setRemovingId] = useState<string | number | null>(null);
  const [actionError, setActionError] = useState('');
  const [editingItem, setEditingItem] = useState<RequisitionItem | null>(null);
  const [editValues, setEditValues] = useState<EditValues>({price: '', quantity: '', quantity_type: 'unit', currency: '', status: false, note: '', expired_date: '', supplier_id: ''});
  const [updating, setUpdating] = useState(false);
  const [updatingStatus, setUpdatingStatus] = useState(false);
  const [supplierQuery, setSupplierQuery] = useState('');
  const [supplierSearchTerm, setSupplierSearchTerm] = useState('');
  useEffect(() => { const timer = setTimeout(() => setSupplierSearchTerm(supplierQuery.trim()), 300); return () => clearTimeout(timer); }, [supplierQuery]);
  const editingDetailId = editingItem?.product_detail_id || editingItem?.id;
  const supplierSearch = useApiData<Supplier[]>(editingDetailId && supplierSearchTerm ? endpoints.supplierSearch(editingDetailId, supplierSearchTerm) : null, []);
  const supplierOptions = useMemo(() => {
    const combined = supplierSearchTerm ? supplierSearch.data : suppliers.data;
    const current = suppliers.data.find((supplier) => String(supplier.id) === editValues.supplier_id);
    return [...(current ? [current] : []), ...combined].filter((supplier, index, list) => list.findIndex((item) => String(item.id) === String(supplier.id)) === index);
  }, [supplierSearchTerm, supplierSearch.data, suppliers.data, editValues.supplier_id]);

  const existingIds = useMemo(
    () => new Set((result.data.product_items || []).map((item) => String(item.product_detail_id || item.id))),
    [result.data.product_items],
  );
  const availableProducts = useMemo(() => products.data.map((product) => ({
    ...product,
    product_details: (product.product_details || []).filter((detail) => !existingIds.has(String(detail.id))),
  })).filter((product) => product.product_details?.length && product.name.toLowerCase().includes(query.trim().toLowerCase())), [products.data, existingIds, query]);
  const selectedIds = Object.keys(selected).filter((key) => selected[key]);

  const addItems = async () => {
    if (!id || !selectedIds.length) return;
    setSaving(true); setActionError('');
    try {
      await addRequisitionItems(id, selectedIds);
      await result.refresh();
      setSelected({}); setQuery(''); setPickerOpen(false);
      showFeedback('success', `${selectedIds.length} item${selectedIds.length === 1 ? '' : 's'} added to the requisition.`);
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Could not add items';
      setActionError(message); showFeedback('error', message);
    } finally { setSaving(false); }
  };

  const removeItem = async (productDetailId: string | number) => {
    if (!id) return;
    setActionError('');
    try {
      await removeRequisitionItem(id, productDetailId);
      setRemovingId(null);
      await result.refresh();
      showFeedback('success', 'Item removed from the requisition.');
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Could not remove item';
      setActionError(message); showFeedback('error', message);
    }
  };

  const startEditing = (item: RequisitionItem) => {
    setActionError('');
    setSupplierQuery(''); setSupplierSearchTerm('');
    setEditingItem(item);
    setEditValues({
      price: String(item.price ?? ''), quantity: String(item.quantity ?? ''),
      quantity_type: item.quantity_type || 'unit', currency: item.currency || result.data.price_currency || '',
      status: isPurchased(item.status), note: item.note || '', expired_date: item.expired_date || '', supplier_id: String(item.supplier_id || ''),
    });
  };

  const saveItem = async () => {
    const detailId = editingItem?.product_detail_id || editingItem?.id;
    if (!id || !detailId) return;
    if (!editValues.supplier_id) { const message = 'Select a supplier before saving.'; setActionError(message); showFeedback('error', message); return; }
    if (Number(editValues.quantity) < 0 || Number(editValues.price) < 0) { const message = 'Quantity and price cannot be negative.'; setActionError(message); showFeedback('error', message); return; }
    setUpdating(true); setActionError('');
    try {
      await updateRequisitionItem(id, detailId, editValues);
      await result.refresh();
      setEditingItem(null);
      showFeedback('success', 'Requisition item updated successfully.');
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Could not update item';
      setActionError(message); showFeedback('error', message);
    } finally { setUpdating(false); }
  };

  const changeStatus = async () => {
    if (!id || updatingStatus) return;
    const processed = !result.data.archived;
    setUpdatingStatus(true);
    try {
      await updateRequisitionStatus(id, processed);
      await result.refresh();
      showFeedback('success', processed ? 'Requisition marked as processed.' : 'Requisition reopened successfully.');
    } catch (error) {
      showFeedback('error', error instanceof Error ? error.message : 'Could not update the requisition status.');
    } finally { setUpdatingStatus(false); }
  };

  if (result.loading && !result.data.id) return <SafeAreaView style={styles.safe}><PageHeader title="Requisition detail" back/><LoadingState/></SafeAreaView>;
  if (result.error) return <SafeAreaView style={styles.safe}><PageHeader title="Requisition detail" back/><ErrorState message={result.error} retry={result.refresh}/></SafeAreaView>;
  const req = result.data;
  const items = req.product_items || [];
  const purchasedCount = items.filter((item) => isPurchased(item.status)).length;
  const pendingCount = items.length - purchasedCount;

  return <SafeAreaView style={styles.safe}>
    <PageHeader title={`REQ-${String(req.id).padStart(5, '0')}`} back/>
    <ScrollView contentContainerStyle={styles.content}>
      <Card><View style={styles.summaryTop}><View><Text style={styles.date}>{req.date || 'No date'}</Text><Text style={styles.small}>Purchase requisition · {req.price_currency || '—'}</Text></View><Badge label={req.archived ? 'Processed' : 'Open'} tone={req.archived ? 'gray' : 'green'}/></View><View style={{flexDirection: 'row', gap: 8, marginTop: 16, paddingTop: 14, borderTopWidth: 1, borderTopColor: colors.line}}><SummaryMetric label="Total" value={items.length}/><SummaryMetric label="Purchased" value={purchasedCount} color={colors.pine}/><SummaryMetric label="Pending" value={pendingCount} color={colors.amber}/></View><View style={{flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-end', marginTop: 12}}><Text style={styles.small}>Total amount</Text><Text style={styles.totalValue}>{req.price_currency} {req.total_price || '0'}</Text></View></Card>
      <View style={styles.sectionHead}><Text style={styles.section}>Items ({items.length})</Text>{!req.archived && <Pressable onPress={() => { setActionError(''); setPickerOpen(true); }} style={styles.addButton}><Text style={styles.addButtonText}>＋ Add items</Text></Pressable>}</View>
      {actionError ? <Text style={styles.error}>{actionError}</Text> : null}
      {!items.length ? <EmptyState title="No items yet" message="Use Add items to choose product variants for this requisition."/> : null}
      {items.map((item, index) => { const detailId = item.product_detail_id || item.id; const confirming = removingId === detailId; return <Card key={String(item.requisition_item_id || item.id || index)} style={styles.item}>
        <View style={styles.thumb}><Text>▦</Text></View><View style={{flex: 1}}><Text style={styles.itemName}>{item.name || `Item ${index + 1}`} · {item.size}</Text><Text style={styles.itemMeta}>{item.quantity || 0} {item.quantity_type || 'units'}{item.supplier_name ? ` · ${item.supplier_name}` : ''}</Text><Text style={styles.itemPrice}>{item.currency?.toUpperCase()} {item.price || '—'}</Text>{confirming && <View style={styles.confirmRow}><Text style={styles.confirmText}>Remove this item?</Text><Pressable onPress={() => removeItem(detailId)}><Text style={styles.removeText}>Yes, remove</Text></Pressable><Pressable onPress={() => setRemovingId(null)}><Text style={styles.cancelText}>Cancel</Text></Pressable></View>}</View>
        {confirming ? null : <View style={styles.itemActions}><Badge label={isPurchased(item.status) ? 'Purchased' : 'Pending'} tone={isPurchased(item.status) ? 'green' : 'amber'}/>{!req.archived && <View style={styles.actionButtons}><Pressable accessibilityRole="button" accessibilityLabel={`Edit ${item.name || 'item'}`} onPress={() => startEditing(item)} style={styles.editButton}><Text style={styles.editIcon}>✎</Text></Pressable><Pressable accessibilityRole="button" accessibilityLabel={`Remove ${item.name || 'item'}`} onPress={() => setRemovingId(detailId)} style={styles.removeButton}><Text style={styles.removeIcon}>×</Text></Pressable></View>}</View>}
      </Card>; })}
      <Card><AppButton label={updatingStatus ? 'Updating status…' : req.archived ? 'Reopen requisition' : 'Mark as processed'} onPress={changeStatus} disabled={updatingStatus} variant={req.archived ? 'soft' : 'primary'}/></Card>
    </ScrollView>

    <Modal visible={Boolean(editingItem)} animationType="slide" onRequestClose={() => setEditingItem(null)}>
      <SafeAreaView style={styles.modalSafe}><View style={styles.modalHeader}><View><Text style={styles.modalTitle}>Edit requisition item</Text><Text style={styles.modalHelp}>{editingItem?.name || 'Product'} · {editingItem?.size || 'Variant'}</Text></View><Pressable onPress={() => setEditingItem(null)} style={styles.closeButton}><Text style={styles.closeText}>×</Text></Pressable></View>
        <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={styles.editContent}>
          {actionError ? <Text style={styles.error}>{actionError}</Text> : null}
          <Text style={styles.fieldLabel}>Supplier</Text>
          <View style={styles.supplierSearch}><Text style={styles.supplierSearchIcon}>⌕</Text><TextInput value={supplierQuery} onChangeText={setSupplierQuery} placeholder="Search active suppliers…" placeholderTextColor="#929C95" style={styles.supplierSearchInput}/>{supplierQuery ? <Text onPress={() => setSupplierQuery('')} style={styles.supplierClear}>×</Text> : null}</View>
          {(supplierSearchTerm ? supplierSearch.loading : suppliers.loading) && !supplierOptions.length ? <LoadingState/> : (supplierSearchTerm ? supplierSearch.error : suppliers.error) ? <ErrorState message={(supplierSearchTerm ? supplierSearch.error : suppliers.error)} retry={supplierSearchTerm ? supplierSearch.refresh : suppliers.refresh}/> : <View style={styles.supplierList}>{supplierOptions.map((supplier) => { const active = editValues.supplier_id === String(supplier.id); return <Pressable key={String(supplier.id)} onPress={() => setEditValues((current) => ({...current, supplier_id: String(supplier.id)}))} style={[styles.supplierOption, active && styles.supplierOptionActive]}><View style={[styles.radio, active && styles.radioActive]}/><View style={{flex: 1}}><Text style={[styles.supplierName, active && styles.supplierNameActive]}>{supplier.shop_name || supplier.name || `Supplier #${supplier.id}`}</Text><Text style={styles.supplierMeta}>{[supplier.address?.city, supplier.address?.country].filter(Boolean).join(', ') || 'Address not provided'}</Text></View></Pressable>; })}{!supplierOptions.length ? <Text style={styles.noSuppliers}>{supplierSearchTerm ? 'No active suppliers match your search.' : 'Search for an active supplier to assign this item.'}</Text> : null}</View>}
          <Text style={styles.fieldLabel}>Purchase status</Text><Pressable onPress={() => setEditValues((current) => ({...current, status: !current.status}))} style={[styles.statusToggle, editValues.status && styles.statusToggleActive]}><View style={[styles.toggleDot, editValues.status && styles.toggleDotActive]}/><Text style={[styles.statusText, editValues.status && styles.statusTextActive]}>{editValues.status ? 'Purchased' : 'Pending'}</Text></Pressable>
          <Text style={styles.fieldLabel}>Buying unit</Text><View style={styles.unitRow}>{['unit', 'dozen', 'box'].map((unit) => <Pressable key={unit} onPress={() => setEditValues((current) => ({...current, quantity_type: unit}))} style={[styles.unit, editValues.quantity_type === unit && styles.unitActive]}><Text style={[styles.unitText, editValues.quantity_type === unit && styles.unitTextActive]}>{unit.toUpperCase()}</Text></Pressable>)}</View>
          <View style={styles.fieldRow}><View style={styles.fieldHalf}><Text style={styles.fieldLabel}>Purchase price</Text><TextInput value={editValues.price} onChangeText={(value) => setEditValues((current) => ({...current, price: value}))} keyboardType="decimal-pad" placeholder="0.00" style={styles.editInput}/></View><View style={styles.fieldHalf}><Text style={styles.fieldLabel}>Quantity</Text><TextInput value={editValues.quantity} onChangeText={(value) => setEditValues((current) => ({...current, quantity: value}))} keyboardType="decimal-pad" placeholder="0" style={styles.editInput}/></View></View>
          <Text style={styles.fieldLabel}>Currency</Text><View style={styles.readOnly}><Text style={styles.readOnlyText}>{editValues.currency.toUpperCase() || '—'}</Text></View>
          <DateField label="Expiration date" value={editValues.expired_date} onChange={(value) => setEditValues((current) => ({...current, expired_date: value}))}/>
          <Text style={styles.fieldLabel}>Note</Text><TextInput value={editValues.note} onChangeText={(value) => setEditValues((current) => ({...current, note: value}))} placeholder="Add a note…" multiline numberOfLines={4} style={[styles.editInput, styles.noteInput]}/>
          <View style={styles.purchaseTotal}><Text style={styles.small}>Purchase total</Text><Text style={styles.totalValue}>{editValues.currency.toUpperCase()} {(Number(editValues.quantity || 0) * Number(editValues.price || 0)).toFixed(2)}</Text></View>
          <AppButton label={updating ? 'Saving changes…' : 'Save changes'} onPress={saveItem} disabled={updating}/>
        </ScrollView>
      </SafeAreaView>
    </Modal>

    <Modal visible={pickerOpen} animationType="slide" onRequestClose={() => setPickerOpen(false)}>
      <SafeAreaView style={styles.modalSafe}><View style={styles.modalHeader}><View><Text style={styles.modalTitle}>Add items</Text><Text style={styles.modalHelp}>Choose variants from your product catalog.</Text></View><Pressable onPress={() => setPickerOpen(false)} style={styles.closeButton}><Text style={styles.closeText}>×</Text></Pressable></View>
        <TextInput value={query} onChangeText={setQuery} placeholder="Search products…" placeholderTextColor="#929C95" style={styles.search}/>
        {actionError ? <Text style={[styles.error, {marginHorizontal: 16}]}>{actionError}</Text> : null}
        {products.loading && !products.data.length ? <LoadingState/> : products.error ? <ErrorState message={products.error} retry={products.refresh}/> : <ScrollView contentContainerStyle={styles.pickerList}>{availableProducts.map((product) => <View key={String(product.id)} style={styles.productGroup}><Text style={styles.productName}>{product.name}</Text>{product.product_details?.map((detail) => { const active = Boolean(selected[String(detail.id)]); return <Pressable key={String(detail.id)} onPress={() => setSelected((current) => ({...current, [String(detail.id)]: !active}))} style={[styles.variant, active && styles.variantActive]}><View style={[styles.check, active && styles.checkActive]}><Text style={styles.checkText}>{active ? '✓' : ''}</Text></View><Text style={styles.variantName}>{detail.size || `Variant #${detail.id}`}</Text></Pressable>; })}</View>)}{!availableProducts.length && <EmptyState title="No variants available" message="All matching variants may already be in this requisition."/>}</ScrollView>}
        <View style={styles.modalFooter}><AppButton label={saving ? 'Adding items…' : `Add ${selectedIds.length} item${selectedIds.length === 1 ? '' : 's'}`} onPress={addItems} disabled={saving || !selectedIds.length}/></View>
      </SafeAreaView>
    </Modal>
  </SafeAreaView>;
}

function isPurchased(status: RequisitionItem['status']) { return status === true || status === 1 || status === '1' || status === 'purchased'; }
function SummaryMetric({label, value, color = colors.ink}: {label: string; value: number; color?: string}) { return <View style={{flex: 1, alignItems: 'center', borderRadius: 10, paddingVertical: 8, backgroundColor: colors.cream}}><Text style={styles.small}>{label}</Text><Text style={{fontSize: 19, color, fontWeight: '900', marginTop: 2}}>{value}</Text></View>; }

const styles = StyleSheet.create({
  safe: {flex: 1, backgroundColor: colors.cream}, content: {padding: 16, gap: 12, paddingBottom: 30}, summaryTop: {flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between'}, summaryTotals: {flexDirection: 'row', justifyContent: 'space-between', marginTop: 16, paddingTop: 14, borderTopWidth: 1, borderTopColor: colors.line}, date: {fontSize: 17, color: colors.ink, fontWeight: '900'}, small: {fontSize: 11, color: colors.muted, marginTop: 3}, sectionHead: {flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 5}, section: {fontSize: 16, color: colors.ink, fontWeight: '900'}, addButton: {backgroundColor: colors.pine, paddingHorizontal: 14, paddingVertical: 9, borderRadius: 12}, addButtonText: {color: colors.white, fontSize: 13, fontWeight: '800'}, error: {color: colors.red, fontSize: 13, fontWeight: '700'}, item: {flexDirection: 'row', alignItems: 'center', gap: 12}, thumb: {width: 48, height: 48, borderRadius: 12, backgroundColor: colors.mint, alignItems: 'center', justifyContent: 'center'}, itemName: {fontSize: 14, fontWeight: '800', color: colors.ink}, itemMeta: {fontSize: 12, color: colors.muted, marginTop: 4}, itemPrice: {fontSize: 12, color: colors.pine, fontWeight: '800', marginTop: 3}, itemActions: {alignItems: 'flex-end', gap: 8}, actionButtons: {flexDirection: 'row', gap: 7}, editButton: {width: 30, height: 30, borderRadius: 15, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.mint}, editIcon: {color: colors.pine, fontWeight: '900', fontSize: 16}, removeButton: {width: 30, height: 30, borderRadius: 15, alignItems: 'center', justifyContent: 'center', backgroundColor: '#FDE8E7'}, removeIcon: {color: colors.red, fontWeight: '900', fontSize: 20, lineHeight: 22}, confirmRow: {flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 10, marginTop: 10}, confirmText: {fontSize: 12, color: colors.ink}, removeText: {fontSize: 12, color: colors.red, fontWeight: '900'}, cancelText: {fontSize: 12, color: colors.muted, fontWeight: '800'}, totalValue: {fontSize: 18, color: colors.ink, fontWeight: '900', marginTop: 4}, modalSafe: {flex: 1, backgroundColor: colors.cream}, modalHeader: {padding: 16, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center'}, modalTitle: {fontSize: 22, fontWeight: '900', color: colors.ink}, modalHelp: {fontSize: 12, color: colors.muted, marginTop: 3}, closeButton: {width: 38, height: 38, borderRadius: 19, backgroundColor: colors.white, alignItems: 'center', justifyContent: 'center'}, closeText: {fontSize: 26, color: colors.ink, lineHeight: 28}, editContent: {padding: 16, gap: 10, paddingBottom: 36}, fieldLabel: {fontSize: 12, color: colors.ink, fontWeight: '800', marginTop: 4}, supplierSearch: {height: 44, borderWidth: 1, borderColor: colors.line, backgroundColor: colors.white, borderRadius: 12, paddingHorizontal: 11, flexDirection: 'row', alignItems: 'center'}, supplierSearchIcon: {fontSize: 20, color: colors.muted}, supplierSearchInput: {flex: 1, height: 42, paddingHorizontal: 8, color: colors.ink}, supplierClear: {fontSize: 22, color: colors.muted}, supplierList: {gap: 7}, supplierOption: {minHeight: 58, borderWidth: 1, borderColor: colors.line, backgroundColor: colors.white, borderRadius: 12, padding: 10, flexDirection: 'row', alignItems: 'center', gap: 10}, supplierOptionActive: {borderColor: colors.pine, backgroundColor: colors.mint}, radio: {width: 18, height: 18, borderRadius: 9, borderWidth: 2, borderColor: colors.muted}, radioActive: {borderWidth: 5, borderColor: colors.pine, backgroundColor: colors.white}, supplierName: {fontSize: 13, color: colors.ink, fontWeight: '800'}, supplierNameActive: {color: colors.pine}, supplierMeta: {fontSize: 10, color: colors.muted, marginTop: 3}, noSuppliers: {fontSize: 12, color: colors.muted, padding: 12, textAlign: 'center'}, fieldRow: {flexDirection: 'row', gap: 10}, fieldHalf: {flex: 1}, editInput: {minHeight: 46, borderWidth: 1, borderColor: colors.line, backgroundColor: colors.white, borderRadius: 12, paddingHorizontal: 13, paddingVertical: 10, color: colors.ink}, noteInput: {minHeight: 96, textAlignVertical: 'top'}, statusToggle: {height: 48, flexDirection: 'row', alignItems: 'center', gap: 10, borderWidth: 1, borderColor: colors.line, backgroundColor: colors.white, borderRadius: 12, paddingHorizontal: 13}, statusToggleActive: {borderColor: colors.pine, backgroundColor: colors.mint}, toggleDot: {width: 20, height: 20, borderRadius: 10, borderWidth: 2, borderColor: colors.muted}, toggleDotActive: {borderWidth: 6, borderColor: colors.pine, backgroundColor: colors.white}, statusText: {color: colors.muted, fontWeight: '700'}, statusTextActive: {color: colors.pine}, unitRow: {flexDirection: 'row', gap: 8}, unit: {flex: 1, height: 42, borderRadius: 11, backgroundColor: colors.white, borderWidth: 1, borderColor: colors.line, alignItems: 'center', justifyContent: 'center'}, unitActive: {backgroundColor: colors.pine, borderColor: colors.pine}, unitText: {fontSize: 11, color: colors.muted, fontWeight: '800'}, unitTextActive: {color: colors.white}, readOnly: {height: 46, borderRadius: 12, backgroundColor: '#ECEFED', paddingHorizontal: 13, justifyContent: 'center'}, readOnlyText: {color: colors.muted, fontWeight: '800'}, purchaseTotal: {padding: 14, backgroundColor: colors.mint, borderRadius: 12}, search: {marginHorizontal: 16, marginBottom: 10, borderWidth: 1, borderColor: colors.line, backgroundColor: colors.white, borderRadius: 14, paddingHorizontal: 14, paddingVertical: 12, color: colors.ink}, pickerList: {padding: 16, gap: 12, paddingBottom: 110}, productGroup: {backgroundColor: colors.white, borderRadius: 16, padding: 14, gap: 8}, productName: {fontSize: 15, fontWeight: '900', color: colors.ink}, variant: {flexDirection: 'row', alignItems: 'center', gap: 10, padding: 11, borderWidth: 1, borderColor: colors.line, borderRadius: 12}, variantActive: {borderColor: colors.pine, backgroundColor: colors.mint}, check: {width: 22, height: 22, borderRadius: 6, borderWidth: 1, borderColor: colors.line, alignItems: 'center', justifyContent: 'center'}, checkActive: {backgroundColor: colors.pine, borderColor: colors.pine}, checkText: {color: colors.white, fontWeight: '900'}, variantName: {color: colors.ink, fontSize: 13, fontWeight: '700'}, modalFooter: {position: 'absolute', left: 0, right: 0, bottom: 0, padding: 16, backgroundColor: colors.white, borderTopWidth: 1, borderTopColor: colors.line},
});
