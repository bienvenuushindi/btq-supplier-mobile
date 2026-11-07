import {useLocalSearchParams} from 'expo-router';
import CategoryChips from '@/components/category-chips';
import {usePaginatedApiData} from '@/hooks/use-paginated-api-data';
import {useState} from 'react';
import {FlatList, Image, Pressable, StyleSheet, Text, TextInput as NativeTextInput, TextInputProps, View} from 'react-native';
import {SafeAreaView} from 'react-native-safe-area-context';
import PageHeader from '@/components/page-header';
import {AppButton, Badge, EmptyState, ErrorState, LoadingState} from '@/components/ui';
import {colors} from '@/constants/theme';
import {addVariantsToShop, endpoints, productImageUrl, withQuery} from '@/lib/api';
import {useApiData} from '@/hooks/use-api-data';
import {useAuth} from '@/context/auth-context';
import type {Category, Product, ProductDetail} from '@/types';

function TextInput(props: TextInputProps) {
  return <NativeTextInput autoCorrect={false} spellCheck={false} {...props}/>;
}

export default function MarketScreen({categoryId: lockedCategoryId, embedded = false}: {categoryId?: string; embedded?: boolean} = {}) {
  const params = useLocalSearchParams<{categoryId?: string}>();
  const [selectedCategory, setSelectedCategory] = useState('');
  const categoryId = lockedCategoryId || params.categoryId || selectedCategory;
  const categories = useApiData<Category[]>(endpoints.shopCategories, []);
  const [query, setQuery] = useState(''); const [selected, setSelected] = useState<Record<string, ProductDetail>>({}); const [saving, setSaving] = useState(false); const [feedback, setFeedback] = useState<{tone: 'success' | 'error'; message: string} | null>(null);
  const {user} = useAuth(); const result = usePaginatedApiData<Product>(withQuery(endpoints.productMarket, {category_id: categoryId, shop_categories: 'true', q: query.trim()}));
  const products = result.data;
  const selectedDetails = Object.values(selected);
  const toggle = (detail: ProductDetail) => setSelected((state) => {
    const next = {...state}; const id = String(detail.id);
    if (next[id]) delete next[id]; else next[id] = detail;
    return next;
  });
  const add = async () => {
    if (!selectedDetails.length) return;
    const addedCount = selectedDetails.length;
    setFeedback(null);
    setSaving(true);
    try {
      await addVariantsToShop(selectedDetails.map((detail) => ({product_detail_id: detail.id, currency: user?.default_currency || 'usd', supplier_status: true})));
      setSelected({});
      setFeedback({tone: 'success', message: `${addedCount} variant${addedCount === 1 ? '' : 's'} added to your shop successfully.`});
      await result.refresh();
    } catch (error) { setFeedback({tone: 'error', message: error instanceof Error ? error.message : 'Could not add variants. Please try again.'}); }
    finally { setSaving(false); }
  };

  return <SafeAreaView edges={embedded ? [] : undefined} style={styles.safe}>{!embedded && <PageHeader title="Product market" back/>}<View style={styles.search}><TextInput value={query} onChangeText={setQuery} placeholder="Search market products…" placeholderTextColor="#929C95" style={styles.input}/><Badge label={`${selectedDetails.length} selected`} tone={selectedDetails.length ? 'green' : 'gray'}/></View>{!lockedCategoryId && !params.categoryId && <CategoryChips categories={categories.data} value={selectedCategory} onChange={setSelectedCategory}/>}{!categories.loading && !categories.data.length && <Text style={{padding: 14, color: colors.muted}}>Select shop categories in the Categories tab to browse the market.</Text>}{feedback ? <View accessibilityRole="alert" style={[styles.feedback, feedback.tone === 'success' ? styles.feedbackSuccess : styles.feedbackError]}><Text style={[styles.feedbackText, feedback.tone === 'success' ? styles.feedbackSuccessText : styles.feedbackErrorText]}>{feedback.message}</Text><Pressable accessibilityRole="button" accessibilityLabel="Dismiss message" onPress={() => setFeedback(null)}><Text style={[styles.feedbackClose, feedback.tone === 'success' ? styles.feedbackSuccessText : styles.feedbackErrorText]}>×</Text></Pressable></View> : null}{result.loading && !result.data.length ? <LoadingState/> : result.error ? <ErrorState message={result.error} retry={result.refresh}/> : <FlatList data={products} onEndReached={result.loadMore} onEndReachedThreshold={0.4} refreshing={result.loading} onRefresh={result.refresh} ListFooterComponent={result.hasMore ? <Pressable onPress={result.loadMore}><Text style={{padding: 14, textAlign: 'center', color: colors.pine}}>{result.loadingMore ? 'Loading…' : 'Load more'}</Text></Pressable> : null} keyExtractor={(item) => String(item.id)} contentContainerStyle={styles.list} ListEmptyComponent={<EmptyState title="No products available" message="Everything available may already be in your shop."/>} renderItem={({item}) => <View style={styles.product}><View style={styles.productHeader}><MarketProductImage key={item.image_urls?.[0] || 'placeholder'} image={item.image_urls?.[0]}/><View style={styles.productCopy}><Text style={styles.productName}>{item.name}</Text><Text style={styles.description}>{item.short_description || 'Choose one or more variants'}</Text></View></View>{(item.product_details || []).map((detail) => { const active = Boolean(selected[String(detail.id)]); return <Pressable key={String(detail.id)} onPress={() => toggle(detail)} style={[styles.variant, active && styles.variantActive]}><View style={[styles.check, active && styles.checkActive]}><Text style={styles.checkText}>{active ? '✓' : ''}</Text></View><View style={{flex: 1}}><Text style={styles.variantName}>{detail.size || `Variant #${detail.id}`}</Text><Text style={styles.variantMeta}>{detail.box_units ? `${detail.box_units} units / box` : 'Pricing can be added later'}</Text></View><Badge label={(detail.approval_status || 'approved').replaceAll('_', ' ')} tone="green"/></Pressable>})}</View>}/>}<View style={styles.footer}><AppButton label={saving ? 'Adding variants…' : `Add ${selectedDetails.length} to my shop`} onPress={add} disabled={saving || !selectedDetails.length}/></View></SafeAreaView>;
}

function MarketProductImage({image}: {image?: string}) {
  const [failed, setFailed] = useState(false);
  return failed ? <View style={styles.imagePlaceholder}><Text style={styles.imagePlaceholderIcon}>▦</Text></View> : <Image source={{uri: productImageUrl(image)}} style={styles.productImage} onError={() => setFailed(true)}/>;
}

const styles = StyleSheet.create({safe: {flex: 1, backgroundColor: colors.cream}, search: {backgroundColor: colors.white, padding: 14, gap: 10, flexDirection: 'row', alignItems: 'center'}, input: {height: 44, flex: 1, borderRadius: 13, backgroundColor: '#F1F3F1', paddingHorizontal: 14, color: colors.ink}, feedback: {marginHorizontal: 14, marginTop: 10, borderWidth: 1, borderRadius: 12, paddingHorizontal: 12, paddingVertical: 10, flexDirection: 'row', alignItems: 'center', gap: 10}, feedbackSuccess: {backgroundColor: colors.mint, borderColor: '#B8DCCB'}, feedbackError: {backgroundColor: colors.redSoft, borderColor: '#F2B8B5'}, feedbackText: {flex: 1, fontSize: 12, fontWeight: '700'}, feedbackSuccessText: {color: colors.pine}, feedbackErrorText: {color: colors.red}, feedbackClose: {fontSize: 20, fontWeight: '700', paddingHorizontal: 4}, list: {padding: 14, paddingBottom: 110, gap: 12}, product: {borderWidth: 1, borderColor: colors.line, borderRadius: 18, padding: 14, backgroundColor: colors.white}, productHeader: {flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 10}, productCopy: {flex: 1}, productImage: {width: 68, height: 68, borderRadius: 14, backgroundColor: colors.cream}, imagePlaceholder: {width: 68, height: 68, borderRadius: 14, backgroundColor: colors.mint, alignItems: 'center', justifyContent: 'center'}, imagePlaceholderIcon: {fontSize: 24, color: colors.pine}, productName: {fontSize: 16, fontWeight: '900', color: colors.ink}, description: {fontSize: 12, color: colors.muted, marginTop: 4}, variant: {minHeight: 68, flexDirection: 'row', alignItems: 'center', gap: 10, borderTopWidth: 1, borderTopColor: colors.line, paddingVertical: 10}, variantActive: {backgroundColor: colors.mint, marginHorizontal: -7, paddingHorizontal: 7, borderRadius: 12}, check: {width: 22, height: 22, borderRadius: 7, borderWidth: 1.5, borderColor: '#BAC3BD', alignItems: 'center', justifyContent: 'center'}, checkActive: {backgroundColor: colors.pine, borderColor: colors.pine}, checkText: {color: colors.white, fontWeight: '900'}, variantName: {fontSize: 13, fontWeight: '800', color: colors.ink}, variantMeta: {fontSize: 11, color: colors.muted, marginTop: 3}, footer: {position: 'absolute', left: 0, right: 0, bottom: 0, padding: 14, backgroundColor: colors.white, borderTopWidth: 1, borderTopColor: colors.line}});
