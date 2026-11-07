import {useState} from 'react';
import {Pressable, ScrollView, StyleSheet, Text, TextInput, View} from 'react-native';
import {SafeAreaView} from 'react-native-safe-area-context';
import {useRouter} from 'expo-router';
import PageHeader from '@/components/page-header';
import {AppButton, Card, Field} from '@/components/ui';
import {colors} from '@/constants/theme';
import {createProduct, createProductDetail, endpoints} from '@/lib/api';
import {useFeedback} from '@/context/feedback-context';
import {useAuth} from '@/context/auth-context';
import {isAdmin} from '@/lib/roles';
import PhotoAttachments, {PhotoAsset} from '@/components/photo-attachments';
import DateField from '@/components/date-field';
import CategorySelector from '@/components/category-selector';
import {useApiData} from '@/hooks/use-api-data';
import type {Category} from '@/types';

type Scope = 'public_catalog' | 'private_catalog';
type VariantDraft = {key: number; size: string; expired_date: string; dozen_units: string; box_units: string; photos: PhotoAsset[]};

const newVariant = (key: number): VariantDraft => ({key, size: '', expired_date: '', dozen_units: '12', box_units: '', photos: []});

export default function CreateProductScreen() {
  const router = useRouter();
  const {showFeedback} = useFeedback();
  const {user} = useAuth(); const admin = isAdmin(user);
  const categories = useApiData<Category[]>(admin ? endpoints.categoryCatalog : endpoints.shopCategories, []);
  const [name, setName] = useState('');
  const [countryOrigin, setCountryOrigin] = useState('');
  const [shortDescription, setShortDescription] = useState('');
  const [description, setDescription] = useState('');
  const [scope, setScope] = useState<Scope>('private_catalog');
  const [selectedCategoryIds, setSelectedCategoryIds] = useState<string[]>([]);
  const [expirable, setExpirable] = useState<boolean | null>(null);
  const [photos, setPhotos] = useState<PhotoAsset[]>([]);
  const [variants, setVariants] = useState<VariantDraft[]>([newVariant(1)]);
  const [nextKey, setNextKey] = useState(2);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const updateVariant = (key: number, field: Exclude<keyof VariantDraft, 'key' | 'photos'>, value: string) => setVariants((current) => current.map((variant) => variant.key === key ? {...variant, [field]: value} : variant));
  const addVariant = () => { setVariants((current) => [...current, newVariant(nextKey)]); setNextKey((value) => value + 1); };
  const removeVariant = (key: number) => setVariants((current) => current.filter((variant) => variant.key !== key));

  const submit = async () => {
    if (!name.trim() || !countryOrigin.trim() || !shortDescription.trim()) {
      const message = 'Name, country of origin, and short description are required.';
      setError(message); showFeedback('error', message); return;
    }
    if (expirable === null) {
      const message = 'Choose whether this product has an expiration date.';
      setError(message); showFeedback('error', message); return;
    }
    if (!variants.length || variants.some((variant) => !variant.size.trim() || (expirable && !variant.expired_date.trim()))) {
      const message = expirable ? 'Add at least one variant with its size and expiration date.' : 'Add at least one variant with its size.';
      setError(message); showFeedback('error', message); return;
    }

    setSaving(true); setError('');
    let productId: string | number | null = null;
    try {
      const product = await createProduct({name: name.trim(), short_description: shortDescription.trim(), description: description.trim(), country_origin: countryOrigin.trim().toUpperCase(), expirable, catalog_scope: scope, categories: selectedCategoryIds.join(',')}, photos);
      productId = product.id;
      for (const variant of variants) {
        await createProductDetail(product.id, {size: variant.size.trim(), expired_date: expirable ? variant.expired_date.trim() : undefined, dozen_units: Number(variant.dozen_units || 0), box_units: Number(variant.box_units || 0)}, variant.photos);
      }
      showFeedback('success', admin ? `${name.trim()} was created and approved.` : `${name.trim()} was submitted for admin approval.`);
      router.replace(`/products/${product.id}`);
    } catch (value) {
      const message = value instanceof Error ? value.message : 'Could not create the product.';
      const fullMessage = productId ? `The product was created, but a variant failed: ${message}` : message;
      setError(fullMessage); showFeedback('error', fullMessage);
    } finally { setSaving(false); }
  };

  return <SafeAreaView style={styles.safe}><PageHeader title="Create product" back/><ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={styles.content}>
    <View><Text style={styles.title}>{admin ? 'Add a catalog product' : 'Submit a missing product'}</Text><Text style={styles.help}>{admin ? 'Products created by an administrator are approved and activated immediately.' : 'Your product and its variants will remain pending and inactive until an administrator approves them.'}</Text></View>
    {error ? <View style={styles.error}><Text style={styles.errorText}>{error}</Text></View> : null}
    {!admin && <Card style={styles.sectionCard}>
      <Text style={styles.section}>Product information</Text>
      <Field label="Product name" value={name} onChangeText={setName} placeholder="Product name"/>
      <Field label="Country of origin" value={countryOrigin} onChangeText={setCountryOrigin} autoCapitalize="characters" placeholder="Country code, e.g. CD"/>
      <Text style={styles.label}>Short description</Text><TextInput value={shortDescription} onChangeText={setShortDescription} multiline placeholder="Short product summary" placeholderTextColor="#9BA49E" style={styles.textarea}/>
      <Text style={styles.label}>Description (optional)</Text><TextInput value={description} onChangeText={setDescription} multiline placeholder="Full product description" placeholderTextColor="#9BA49E" style={styles.textarea}/>
      <PhotoAttachments photos={photos} onChange={setPhotos} title="Product photos"/>
    </Card>}
    <Card style={styles.sectionCard}>
      <Text style={styles.section}>Product categories</Text>
      <Text style={styles.help}>Choose the categories that best describe this product.</Text>
      {categories.loading && !categories.data.length ? <Text style={styles.help}>Loading categories…</Text> : categories.error ? <Text style={styles.errorText}>{categories.error}</Text> : <CategorySelector categories={categories.data} selectedIds={selectedCategoryIds} onChange={setSelectedCategoryIds} emptyMessage={admin ? 'Create a category first.' : 'Select categories for your shop before assigning them to products.'}/>}
    </Card>
    <Card style={styles.sectionCard}>
      <Text style={styles.section}>Catalog visibility</Text>
      <View style={styles.scopeRow}>{(['private_catalog', 'public_catalog'] as Scope[]).map((value) => <Pressable key={value} onPress={() => setScope(value)} style={[styles.scope, scope === value && styles.scopeActive]}><Text style={[styles.scopeTitle, scope === value && styles.scopeTitleActive]}>{value === 'private_catalog' ? 'Private' : 'Public'}</Text><Text style={[styles.scopeHelp, scope === value && styles.scopeHelpActive]}>{value === 'private_catalog' ? 'Only your shop catalog' : 'Eligible for the shared market after approval'}</Text></Pressable>)}</View>
    </Card>
    <Card style={styles.sectionCard}><Text style={styles.section}>Expiration tracking</Text><Text style={styles.help}>Does this product have a best-before or expiration date?</Text><View style={styles.scopeRow}>{([true, false] as const).map((value) => <Pressable key={String(value)} accessibilityRole="radio" accessibilityState={{selected: expirable === value}} onPress={() => setExpirable(value)} style={[styles.scope, expirable === value && styles.scopeActive]}><Text style={[styles.scopeTitle, expirable === value && styles.scopeTitleActive]}>{value ? 'Yes, expirable' : 'No expiration date'}</Text><Text style={[styles.scopeHelp, expirable === value && styles.scopeHelpActive]}>{value ? 'Track expiry dates for each product variant and shop stock.' : 'Expiration date fields will be hidden for this product.'}</Text></Pressable>)}</View></Card>
    <View style={styles.sectionHead}><View><Text style={styles.section}>Product variants</Text><Text style={styles.help}>Add each available size or presentation.</Text></View><Pressable onPress={addVariant} style={styles.add}><Text style={styles.addText}>＋ Add</Text></Pressable></View>
    {variants.map((variant, index) => <Card key={variant.key} style={styles.sectionCard}><View style={styles.variantHead}><Text style={styles.variantTitle}>Variant {index + 1}</Text>{variants.length > 1 ? <Pressable onPress={() => removeVariant(variant.key)}><Text style={styles.remove}>Remove</Text></Pressable> : null}</View><Field label="Size / presentation" value={variant.size} onChangeText={(value) => updateVariant(variant.key, 'size', value)} placeholder="e.g. Small, 500 ml"/>{expirable && <DateField label="Expiration date" value={variant.expired_date} onChange={(value) => updateVariant(variant.key, 'expired_date', value)}/>}<View style={styles.row}><View style={styles.half}><Field label="Units per group" value={variant.dozen_units} onChangeText={(value) => updateVariant(variant.key, 'dozen_units', value)} keyboardType="number-pad" placeholder="12"/></View><View style={styles.half}><Field label="Units per box" value={variant.box_units} onChangeText={(value) => updateVariant(variant.key, 'box_units', value)} keyboardType="number-pad" placeholder="0"/></View></View><PhotoAttachments photos={variant.photos} onChange={(photos) => setVariants((current) => current.map((item) => item.key === variant.key ? {...item, photos} : item))} title="Variant photos"/></Card>)}
    <AppButton label={saving ? 'Saving product…' : admin ? 'Create product' : 'Submit product'} onPress={submit} disabled={saving}/>
  </ScrollView></SafeAreaView>;
}

const styles = StyleSheet.create({safe: {flex: 1, backgroundColor: colors.cream}, content: {padding: 16, gap: 14, paddingBottom: 40}, title: {fontSize: 22, fontWeight: '900', color: colors.ink}, help: {fontSize: 12, lineHeight: 18, color: colors.muted, marginTop: 4}, error: {borderRadius: 12, padding: 12, backgroundColor: colors.redSoft}, errorText: {fontSize: 12, lineHeight: 18, fontWeight: '700', color: colors.red}, sectionCard: {gap: 12}, section: {fontSize: 16, fontWeight: '900', color: colors.ink}, label: {fontSize: 13, color: colors.ink, fontWeight: '700'}, textarea: {minHeight: 88, borderWidth: 1, borderColor: colors.line, backgroundColor: colors.white, borderRadius: 13, paddingHorizontal: 14, paddingVertical: 12, color: colors.ink, textAlignVertical: 'top'}, scopeRow: {gap: 8}, scope: {borderWidth: 1, borderColor: colors.line, borderRadius: 13, padding: 12}, scopeActive: {borderColor: colors.pine, backgroundColor: colors.mint}, scopeTitle: {fontSize: 13, fontWeight: '900', color: colors.ink}, scopeTitleActive: {color: colors.pine}, scopeHelp: {fontSize: 11, lineHeight: 16, color: colors.muted, marginTop: 3}, scopeHelpActive: {color: colors.pine}, sectionHead: {flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between'}, add: {borderRadius: 12, backgroundColor: colors.mint, paddingHorizontal: 12, paddingVertical: 9}, addText: {fontSize: 12, fontWeight: '900', color: colors.pine}, variantHead: {flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center'}, variantTitle: {fontSize: 14, fontWeight: '900', color: colors.ink}, remove: {fontSize: 12, fontWeight: '800', color: colors.red}, row: {flexDirection: 'row', gap: 10}, half: {flex: 1}});
