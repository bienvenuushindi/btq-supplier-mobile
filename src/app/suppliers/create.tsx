import {useState} from 'react';
import {ScrollView, StyleSheet, Text} from 'react-native';
import {SafeAreaView} from 'react-native-safe-area-context';
import {useRouter} from 'expo-router';
import PageHeader from '@/components/page-header';
import {AppButton, Card, Field} from '@/components/ui';
import {colors} from '@/constants/theme';
import {createSupplier} from '@/lib/api';
import {useFeedback} from '@/context/feedback-context';
import PhotoAttachments, {PhotoAsset} from '@/components/photo-attachments';

export default function CreateSupplierScreen() {
  const router = useRouter(); const {showFeedback} = useFeedback();
  const [values, setValues] = useState({name: '', email: '', phone_number: '', shop_name: '', address1: '', city: '', country_name: ''});
  const [saving, setSaving] = useState(false);
  const [photos, setPhotos] = useState<PhotoAsset[]>([]);
  const field = (key: keyof typeof values) => (value: string) => setValues((current) => ({...current, [key]: value}));
  const submit = async () => {
    if (!values.name.trim() || !values.email.trim() || !values.shop_name.trim()) return showFeedback('error', 'Name, email, and shop name are required.');
    setSaving(true);
    try { const supplier = await createSupplier(values, photos); showFeedback('success', supplier.temporary_password ? `Supplier created. Temporary password: ${supplier.temporary_password}` : 'Supplier created.'); router.replace(`/suppliers/${supplier.id}`); }
    catch (value) { showFeedback('error', value instanceof Error ? value.message : 'Could not create supplier.'); }
    finally { setSaving(false); }
  };
  return <SafeAreaView style={styles.safe}><PageHeader title="Add supplier" back/><ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={styles.content}><Text style={styles.help}>Create the supplier’s account and shop. They will be required to change the temporary password.</Text><Card style={styles.card}><Field label="Contact name" value={values.name} onChangeText={field('name')} placeholder="Full name"/><Field label="Email" value={values.email} onChangeText={field('email')} keyboardType="email-address" autoCapitalize="none" placeholder="supplier@example.com"/><Field label="Phone" value={values.phone_number} onChangeText={field('phone_number')} keyboardType="phone-pad" placeholder="Phone number"/><Field label="Shop name" value={values.shop_name} onChangeText={field('shop_name')} placeholder="Business name"/><Field label="Address" value={values.address1} onChangeText={field('address1')} placeholder="Street address"/><Field label="City" value={values.city} onChangeText={field('city')} placeholder="City"/><Field label="Country" value={values.country_name} onChangeText={field('country_name')} placeholder="Country"/><PhotoAttachments photos={photos} onChange={setPhotos} title="Supplier photos"/></Card><AppButton label={saving ? 'Creating…' : 'Create supplier'} onPress={submit} disabled={saving}/></ScrollView></SafeAreaView>;
}
const styles = StyleSheet.create({safe: {flex: 1, backgroundColor: colors.cream}, content: {padding: 16, gap: 14, paddingBottom: 36}, help: {fontSize: 12, lineHeight: 18, color: colors.muted}, card: {gap: 12}});
