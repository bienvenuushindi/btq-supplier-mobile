import {useState} from 'react';
import {Pressable, ScrollView, StyleSheet, Text, View} from 'react-native';
import {SafeAreaView} from 'react-native-safe-area-context';
import {useRouter} from 'expo-router';
import PageHeader from '@/components/page-header';
import {AppButton, Card} from '@/components/ui';
import {colors} from '@/constants/theme';
import {createRequisition} from '@/lib/api';
import {useAuth} from '@/context/auth-context';
import {useFeedback} from '@/context/feedback-context';
import DateField from '@/components/date-field';

const currencies = ['fc', 'rw', 'ugx', 'usd'];

function tomorrow() {
  const date = new Date();
  date.setDate(date.getDate() + (date.getDay() === 6 ? 2 : 1));
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}

export default function CreateRequisitionScreen() {
  const router = useRouter();
  const {user} = useAuth();
  const {showFeedback} = useFeedback();
  const [date, setDate] = useState(tomorrow);
  const [currency, setCurrency] = useState(String(user?.default_currency || 'usd').toLowerCase());
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const submit = async () => {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) { const message = 'Enter the requisition date as YYYY-MM-DD.'; setError(message); showFeedback('error', message); return; }
    setSaving(true); setError('');
    try {
      const requisition = await createRequisition(date, currency);
      showFeedback('success', 'Requisition created successfully.');
      router.replace(`/requisitions/${requisition.id}`);
    } catch (value) {
      const message = value instanceof Error ? value.message : 'Could not create the requisition.';
      setError(message); showFeedback('error', message);
    } finally { setSaving(false); }
  };

  return <SafeAreaView style={styles.safe}><PageHeader title="New requisition" back/><ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={styles.content}><View><Text style={styles.title}>Create purchase requisition</Text><Text style={styles.help}>Choose the planned purchase date and currency. You can add product variants on the next screen.</Text></View>{error ? <View style={styles.error}><Text style={styles.errorText}>{error}</Text></View> : null}<Card style={styles.form}><DateField label="Purchase date" value={date} onChange={setDate}/><Text style={styles.label}>Currency</Text><View style={styles.currencies}>{currencies.map((value) => <Pressable key={value} onPress={() => setCurrency(value)} style={[styles.currency, currency === value && styles.currencyActive]}><Text style={[styles.currencyText, currency === value && styles.currencyTextActive]}>{value.toUpperCase()}</Text></Pressable>)}</View></Card><AppButton label={saving ? 'Creating requisition…' : 'Create requisition'} onPress={submit} disabled={saving}/></ScrollView></SafeAreaView>;
}

const styles = StyleSheet.create({safe: {flex: 1, backgroundColor: colors.cream}, content: {padding: 16, gap: 14, paddingBottom: 32}, title: {fontSize: 22, color: colors.ink, fontWeight: '900'}, help: {fontSize: 13, lineHeight: 20, color: colors.muted, marginTop: 5}, error: {padding: 12, borderRadius: 12, backgroundColor: colors.redSoft}, errorText: {fontSize: 12, color: colors.red, fontWeight: '700'}, form: {gap: 12}, label: {fontSize: 13, color: colors.ink, fontWeight: '800'}, currencies: {flexDirection: 'row', gap: 8}, currency: {flex: 1, height: 42, borderWidth: 1, borderColor: colors.line, borderRadius: 11, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.white}, currencyActive: {borderColor: colors.pine, backgroundColor: colors.pine}, currencyText: {fontSize: 11, color: colors.muted, fontWeight: '900'}, currencyTextActive: {color: colors.white}});
