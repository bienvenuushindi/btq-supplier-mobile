import {useEffect, useState} from 'react';
import {ScrollView, StyleSheet, Text, TextInput, View} from 'react-native';
import {SafeAreaView} from 'react-native-safe-area-context';
import {useLocalSearchParams, useRouter} from 'expo-router';
import PageHeader from '@/components/page-header';
import {AppButton, Card, ErrorState, Field, LoadingState} from '@/components/ui';
import {colors} from '@/constants/theme';
import {endpoints, updateProduct} from '@/lib/api';
import {useApiData} from '@/hooks/use-api-data';
import {useFeedback} from '@/context/feedback-context';
import type {Product} from '@/types';
import PhotoAttachments, {PhotoAsset} from '@/components/photo-attachments';

export default function EditProductScreen() {
  const {id} = useLocalSearchParams<{id: string}>(); const router = useRouter(); const {showFeedback} = useFeedback();
  const result = useApiData<Product>(id ? endpoints.product(id) : null, {} as Product);
  const [values, setValues] = useState({name: '', short_description: '', description: '', country_origin: '', approval_status: 'pending_review', rejection_reason: ''}); const [saving, setSaving] = useState(false);
  const [photos, setPhotos] = useState<PhotoAsset[]>([]);
  useEffect(() => { if (!result.data.id) return; const timer = setTimeout(() => setValues({name: result.data.name || '', short_description: result.data.short_description || '', description: result.data.description || '', country_origin: (result.data as Product & {country_origin?: string}).country_origin || '', approval_status: result.data.approval_status || 'pending_review', rejection_reason: ''}), 0); return () => clearTimeout(timer); }, [result.data]);
  const field = (key: keyof typeof values) => (value: string) => setValues((current) => ({...current, [key]: value}));
  const save = async (approvalStatus = values.approval_status) => { if (!id) return; setSaving(true); try { await updateProduct(id, {...values, approval_status: approvalStatus}, photos, result.data.image_urls || []); showFeedback('success', approvalStatus === 'approved' ? 'Product approved.' : approvalStatus === 'rejected' ? 'Product rejected.' : 'Product updated.'); router.back(); } catch (value) { showFeedback('error', value instanceof Error ? value.message : 'Could not update product.'); } finally { setSaving(false); } };
  if (result.loading && !result.data.id) return <SafeAreaView style={styles.safe}><PageHeader title="Edit product" back/><LoadingState/></SafeAreaView>;
  if (result.error) return <SafeAreaView style={styles.safe}><PageHeader title="Edit product" back/><ErrorState message={result.error} retry={result.refresh}/></SafeAreaView>;
  return <SafeAreaView style={styles.safe}><PageHeader title="Edit product" back/><ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={styles.content}><Card style={styles.card}><Field label="Product name" value={values.name} onChangeText={field('name')}/><Field label="Country of origin" value={values.country_origin} onChangeText={field('country_origin')} autoCapitalize="characters"/><Text style={styles.label}>Short description</Text><TextInput value={values.short_description} onChangeText={field('short_description')} multiline style={styles.textarea}/><Text style={styles.label}>Description</Text><TextInput value={values.description} onChangeText={field('description')} multiline style={styles.textarea}/><PhotoAttachments photos={photos} onChange={setPhotos} title="Add product photos"/></Card>{values.approval_status === 'pending_review' && <Card style={styles.card}><Text style={styles.section}>Approval</Text><Text style={styles.help}>Approve this product for the public catalog, or reject it with a reason.</Text><Field label="Rejection reason" value={values.rejection_reason} onChangeText={field('rejection_reason')} placeholder="Required when rejecting"/><View style={styles.actions}><View style={{flex: 1}}><AppButton label="Reject" onPress={() => save('rejected')} disabled={saving || !values.rejection_reason.trim()} variant="danger"/></View><View style={{flex: 1}}><AppButton label="Approve" onPress={() => save('approved')} disabled={saving}/></View></View></Card>}<AppButton label={saving ? 'Saving…' : 'Save changes'} onPress={() => save()} disabled={saving}/></ScrollView></SafeAreaView>;
}
const styles = StyleSheet.create({safe: {flex: 1, backgroundColor: colors.cream}, content: {padding: 16, gap: 14, paddingBottom: 36}, card: {gap: 12}, label: {fontSize: 13, color: colors.ink, fontWeight: '700'}, textarea: {minHeight: 88, borderWidth: 1, borderColor: colors.line, backgroundColor: colors.white, borderRadius: 13, padding: 12, color: colors.ink, textAlignVertical: 'top'}, section: {fontSize: 16, fontWeight: '900', color: colors.ink}, help: {fontSize: 12, lineHeight: 18, color: colors.muted}, actions: {flexDirection: 'row', gap: 10}});
