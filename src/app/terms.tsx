import {useState} from 'react';
import {Pressable, ScrollView, StyleSheet, Text, View} from 'react-native';
import {SafeAreaView} from 'react-native-safe-area-context';
import PageHeader from '@/components/page-header';
import {AppButton, Card} from '@/components/ui';
import {colors} from '@/constants/theme';
import {TERMS_SECTIONS, TERMS_VERSION} from '@/constants/terms';
import {useAuth} from '@/context/auth-context';

export default function TermsScreen() {
  const {acceptTerms, signOut} = useAuth();
  const [checked, setChecked] = useState(false); const [saving, setSaving] = useState(false); const [error, setError] = useState('');
  const accept = async () => {
    if (!checked || saving) return;
    setSaving(true); setError('');
    try { await acceptTerms(); } catch (value) {setError(value instanceof Error ? value.message : 'Could not save your acceptance. Please try again.');}
    finally {setSaving(false);}
  };
  return <SafeAreaView style={styles.safe}><PageHeader title="Terms & conditions"/><ScrollView contentContainerStyle={styles.content}><View><Text style={styles.title}>Before you continue</Text><Text style={styles.intro}>Review and accept the Tujiunge terms to use the app. Version {TERMS_VERSION}.</Text></View>{TERMS_SECTIONS.map((section) => <Card key={section.title} style={styles.section}><Text style={styles.sectionTitle}>{section.title}</Text><Text style={styles.body}>{section.body}</Text></Card>)}{error ? <Text accessibilityRole="alert" style={styles.error}>{error}</Text> : null}<Pressable accessibilityRole="checkbox" accessibilityState={{checked}} onPress={() => setChecked((value) => !value)} style={styles.acceptRow}><View style={[styles.checkbox, checked && styles.checkboxChecked]}><Text style={styles.check}>{checked ? '✓' : ''}</Text></View><Text style={styles.acceptText}>I have read and agree to the Tujiunge Terms & Conditions.</Text></Pressable><AppButton label={saving ? 'Saving acceptance…' : 'Accept and continue'} onPress={accept} disabled={!checked || saving}/><Pressable accessibilityRole="button" onPress={signOut} style={styles.decline}><Text style={styles.declineText}>Decline and sign out</Text></Pressable></ScrollView></SafeAreaView>;
}

const styles = StyleSheet.create({safe: {flex: 1, backgroundColor: colors.cream}, content: {padding: 16, gap: 12, paddingBottom: 32}, title: {fontSize: 24, color: colors.ink, fontWeight: '900'}, intro: {fontSize: 13, color: colors.muted, lineHeight: 19, marginTop: 5}, section: {gap: 6}, sectionTitle: {fontSize: 14, color: colors.ink, fontWeight: '900'}, body: {fontSize: 12, color: colors.muted, lineHeight: 18}, acceptRow: {flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 8}, checkbox: {width: 22, height: 22, borderRadius: 6, borderWidth: 1, borderColor: colors.line, backgroundColor: colors.white, alignItems: 'center', justifyContent: 'center'}, checkboxChecked: {backgroundColor: colors.pine, borderColor: colors.pine}, check: {color: colors.white, fontWeight: '900'}, acceptText: {flex: 1, fontSize: 12, color: colors.ink, lineHeight: 18}, error: {fontSize: 12, color: colors.red}, decline: {minHeight: 44, alignItems: 'center', justifyContent: 'center'}, declineText: {fontSize: 12, color: colors.muted, fontWeight: '800'}});
