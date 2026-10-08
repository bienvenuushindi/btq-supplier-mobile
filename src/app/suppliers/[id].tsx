import {useEffect, useState} from 'react';
import {ScrollView, StyleSheet, Switch, Text, View} from 'react-native';
import {SafeAreaView} from 'react-native-safe-area-context';
import {useLocalSearchParams} from 'expo-router';
import PageHeader from '@/components/page-header';
import {AppButton, Badge, Card, ErrorState, Field, LoadingState} from '@/components/ui';
import {colors} from '@/constants/theme';
import {endpoints, updateSupplier} from '@/lib/api';
import {useApiData} from '@/hooks/use-api-data';
import {useFeedback} from '@/context/feedback-context';
import type {Supplier} from '@/types';
import PhotoAttachments, {PhotoAsset} from '@/components/photo-attachments';

export default function ManageSupplierScreen() {
  const {id} = useLocalSearchParams<{id: string}>(); const {showFeedback} = useFeedback();
  const result = useApiData<Supplier>(id ? endpoints.supplier(id) : null, {} as Supplier);
  const [values, setValues] = useState({name: '', email: '', phone_number: '', shop_name: '', address1: '', city: '', country_name: '', tel1: '', active: true}); const [saving, setSaving] = useState(false);
  const [photos, setPhotos] = useState<PhotoAsset[]>([]);
  useEffect(() => { if (!result.data.id) return; const timer = setTimeout(() => setValues({name: result.data.user?.name || '', email: result.data.user?.email || '', phone_number: result.data.user?.phone_number || '', shop_name: result.data.shop_name || '', address1: result.data.address?.address1 || '', city: result.data.address?.city || '', country_name: result.data.address?.country || '', tel1: result.data.address?.tel1 || '', active: result.data.user?.active !== false}), 0); return () => clearTimeout(timer); }, [result.data]);
  const field = (key: Exclude<keyof typeof values, 'active'>) => (value: string) => setValues((current) => ({...current, [key]: value}));
  const save = async () => { if (!id) return; setSaving(true); try { await updateSupplier(id, values, photos, result.data.image_urls || []); showFeedback('success', 'Supplier updated.'); setPhotos([]); await result.refresh(); } catch (value) { showFeedback('error', value instanceof Error ? value.message : 'Could not update supplier.'); } finally { setSaving(false); } };
  if (result.loading && !result.data.id) return <SafeAreaView style={styles.safe}><PageHeader title="Supplier" back/><LoadingState/></SafeAreaView>;
  if (result.error) return <SafeAreaView style={styles.safe}><PageHeader title="Supplier" back/><ErrorState message={result.error} retry={result.refresh}/></SafeAreaView>;
  return <SafeAreaView style={styles.safe}><PageHeader title="Manage supplier" back/><ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={styles.content}><View style={styles.heading}><Text style={styles.title}>{result.data.shop_name}</Text><Badge label={values.active ? 'Active' : 'Deactivated'} tone={values.active ? 'green' : 'red'}/></View><Card style={styles.card}><Field label="Contact name" value={values.name} onChangeText={field('name')}/><Field label="Email" value={values.email} onChangeText={field('email')} keyboardType="email-address" autoCapitalize="none"/><Field label="Phone" value={values.phone_number} onChangeText={field('phone_number')} keyboardType="phone-pad"/><Field label="Shop name" value={values.shop_name} onChangeText={field('shop_name')}/><Field label="Address" value={values.address1} onChangeText={field('address1')}/><Field label="City" value={values.city} onChangeText={field('city')}/><Field label="Country" value={values.country_name} onChangeText={field('country_name')}/><Field label="Shop phone" value={values.tel1} onChangeText={field('tel1')} keyboardType="phone-pad"/><PhotoAttachments photos={photos} onChange={setPhotos} title="Add supplier photos"/></Card><Card style={styles.status}><View style={{flex: 1}}><Text style={styles.statusTitle}>Account access</Text><Text style={styles.statusHelp}>{values.active ? 'Supplier can sign in.' : 'Supplier cannot sign in.'}</Text></View><Switch value={values.active} onValueChange={(active) => setValues((current) => ({...current, active}))} trackColor={{true: colors.pine, false: '#D6DBD7'}}/></Card><AppButton label={saving ? 'Saving…' : 'Save changes'} onPress={save} disabled={saving}/></ScrollView></SafeAreaView>;
}
const styles = StyleSheet.create({safe: {flex: 1, backgroundColor: colors.cream}, content: {padding: 16, gap: 14, paddingBottom: 36}, heading: {gap: 8}, title: {fontSize: 22, fontWeight: '900', color: colors.ink}, card: {gap: 12}, status: {flexDirection: 'row', alignItems: 'center', gap: 12}, statusTitle: {fontSize: 14, fontWeight: '900', color: colors.ink}, statusHelp: {fontSize: 12, color: colors.muted, marginTop: 4}});
