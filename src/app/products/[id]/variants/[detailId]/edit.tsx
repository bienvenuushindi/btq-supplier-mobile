import {useEffect, useState} from 'react';
import {ScrollView, StyleSheet, Text, View} from 'react-native';
import {SafeAreaView} from 'react-native-safe-area-context';
import {useLocalSearchParams, useRouter} from 'expo-router';
import PageHeader from '@/components/page-header';
import {AppButton, Card, ErrorState, Field, LoadingState} from '@/components/ui';
import PhotoAttachments, {PhotoAsset} from '@/components/photo-attachments';
import {colors} from '@/constants/theme';
import {endpoints, updateProductDetail} from '@/lib/api';
import {useApiData} from '@/hooks/use-api-data';
import {useFeedback} from '@/context/feedback-context';
import type {ProductDetail} from '@/types';
import DateField from '@/components/date-field';

export default function EditVariantScreen() {
  const {id, detailId} = useLocalSearchParams<{id: string; detailId: string}>();
  const router = useRouter();
  const {showFeedback} = useFeedback();
  const result = useApiData<ProductDetail>(id && detailId ? endpoints.productDetail(id, detailId) : null, {} as ProductDetail);
  const [values, setValues] = useState({size: '', expired_date: '', dozen_units: '', box_units: '', approval_status: 'pending_review', rejection_reason: ''});
  const [photos, setPhotos] = useState<PhotoAsset[]>([]);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!result.data.id) return;
    const timer = setTimeout(() => setValues({size: result.data.size || '', expired_date: result.data.expired_date || '', dozen_units: String(result.data.dozen_units ?? ''), box_units: String(result.data.box_units ?? ''), approval_status: result.data.approval_status || 'pending_review', rejection_reason: ''}), 0);
    return () => clearTimeout(timer);
  }, [result.data]);

  const field = (key: keyof typeof values) => (value: string) => setValues((current) => ({...current, [key]: value}));
  const save = async (approvalStatus = values.approval_status) => {
    const expirable = result.data.expirable !== false;
    if (!id || !detailId || !values.size.trim() || (expirable && !values.expired_date.trim())) return showFeedback('error', expirable ? 'Size and expiration date are required.' : 'Size is required.');
    setSaving(true);
    try {
      await updateProductDetail(id, detailId, {...values, expired_date: expirable ? values.expired_date : '', approval_status: approvalStatus, dozen_units: Number(values.dozen_units || 0), box_units: Number(values.box_units || 0)}, photos, result.data.image_urls || []);
      showFeedback('success', approvalStatus === 'approved' ? 'Variant approved.' : approvalStatus === 'rejected' ? 'Variant rejected.' : 'Variant updated.');
      router.back();
    } catch (value) { showFeedback('error', value instanceof Error ? value.message : 'Could not update variant.'); }
    finally { setSaving(false); }
  };

  if (result.loading && !result.data.id) return <SafeAreaView style={styles.safe}><PageHeader title="Edit variant" back/><LoadingState/></SafeAreaView>;
  if (result.error) return <SafeAreaView style={styles.safe}><PageHeader title="Edit variant" back/><ErrorState message={result.error} retry={result.refresh}/></SafeAreaView>;

  return <SafeAreaView style={styles.safe}><PageHeader title="Edit variant" back/><ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={styles.content}><Card style={styles.card}><Field label="Size / presentation" value={values.size} onChangeText={field('size')}/>{result.data.expirable !== false && <DateField label="Expiration date" value={values.expired_date} onChange={field('expired_date')}/>}<View style={styles.row}><View style={{flex: 1}}><Field label="Units per group" value={values.dozen_units} onChangeText={field('dozen_units')} keyboardType="number-pad"/></View><View style={{flex: 1}}><Field label="Units per box" value={values.box_units} onChangeText={field('box_units')} keyboardType="number-pad"/></View></View><PhotoAttachments photos={photos} onChange={setPhotos} title="Add variant photos"/></Card>{values.approval_status === 'pending_review' && <Card style={styles.card}><Text style={styles.section}>Approval</Text><Text style={styles.help}>Approve this variant, or reject it with a reason.</Text><Field label="Rejection reason" value={values.rejection_reason} onChangeText={field('rejection_reason')} placeholder="Required when rejecting"/><View style={styles.actions}><View style={{flex: 1}}><AppButton label="Reject" onPress={() => save('rejected')} disabled={saving || !values.rejection_reason.trim()} variant="danger"/></View><View style={{flex: 1}}><AppButton label="Approve" onPress={() => save('approved')} disabled={saving}/></View></View></Card>}<AppButton label={saving ? 'Saving…' : 'Save changes'} onPress={() => save()} disabled={saving}/></ScrollView></SafeAreaView>;
}

const styles = StyleSheet.create({safe: {flex: 1, backgroundColor: colors.cream}, content: {padding: 16, gap: 14, paddingBottom: 36}, card: {gap: 12}, row: {flexDirection: 'row', gap: 10}, section: {fontSize: 16, fontWeight: '900', color: colors.ink}, help: {fontSize: 12, lineHeight: 18, color: colors.muted}, actions: {flexDirection: 'row', gap: 10}});
