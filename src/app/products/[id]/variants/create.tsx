import {useState} from 'react';
import {ScrollView, StyleSheet, View} from 'react-native';
import {SafeAreaView} from 'react-native-safe-area-context';
import {useLocalSearchParams, useRouter} from 'expo-router';
import PageHeader from '@/components/page-header';
import {AppButton, Card, ErrorState, Field, LoadingState} from '@/components/ui';
import PhotoAttachments, {PhotoAsset} from '@/components/photo-attachments';
import {colors} from '@/constants/theme';
import {createProductDetail, endpoints} from '@/lib/api';
import {useApiData} from '@/hooks/use-api-data';
import type {Product} from '@/types';
import {useFeedback} from '@/context/feedback-context';
import DateField from '@/components/date-field';

export default function CreateVariantScreen() {
  const {id} = useLocalSearchParams<{id: string}>(); const router = useRouter(); const {showFeedback} = useFeedback();
  const product = useApiData<Product>(id ? endpoints.product(id) : null, {} as Product);
  const [values, setValues] = useState({size: '', expired_date: '', dozen_units: '12', box_units: ''}); const [photos, setPhotos] = useState<PhotoAsset[]>([]); const [saving, setSaving] = useState(false);
  const field = (key: keyof typeof values) => (value: string) => setValues((current) => ({...current, [key]: value}));
  const expirable = product.data.expirable !== false;
  const submit = async () => { if (!id || !values.size.trim() || (expirable && !values.expired_date.trim())) return showFeedback('error', expirable ? 'Size and expiration date are required.' : 'Size is required.'); setSaving(true); try { await createProductDetail(id, {size: values.size.trim(), expired_date: expirable ? values.expired_date.trim() : undefined, dozen_units: Number(values.dozen_units || 0), box_units: Number(values.box_units || 0)}, photos); showFeedback('success', 'Variant added.'); router.back(); } catch (value) { showFeedback('error', value instanceof Error ? value.message : 'Could not add variant.'); } finally { setSaving(false); } };
  if (product.loading && !product.data.id) return <SafeAreaView style={styles.safe}><PageHeader title="Add variant" back/><LoadingState/></SafeAreaView>;
  if (product.error) return <SafeAreaView style={styles.safe}><PageHeader title="Add variant" back/><ErrorState message={product.error} retry={product.refresh}/></SafeAreaView>;
  return <SafeAreaView style={styles.safe}><PageHeader title="Add variant" back/><ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={styles.content}><Card style={styles.card}><Field label="Size / presentation" value={values.size} onChangeText={field('size')} placeholder="e.g. 500 ml, Large"/>{expirable && <DateField label="Expiration date" value={values.expired_date} onChange={field('expired_date')}/>}<View style={styles.row}><View style={{flex: 1}}><Field label="Units per group" value={values.dozen_units} onChangeText={field('dozen_units')} keyboardType="number-pad"/></View><View style={{flex: 1}}><Field label="Units per box" value={values.box_units} onChangeText={field('box_units')} keyboardType="number-pad"/></View></View><PhotoAttachments photos={photos} onChange={setPhotos} title="Variant photos"/></Card><AppButton label={saving ? 'Adding variant…' : 'Add variant'} onPress={submit} disabled={saving}/></ScrollView></SafeAreaView>;
}
const styles = StyleSheet.create({safe: {flex: 1, backgroundColor: colors.cream}, content: {padding: 16, gap: 14, paddingBottom: 36}, card: {gap: 12}, row: {flexDirection: 'row', gap: 10}});
