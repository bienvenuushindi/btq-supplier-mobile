import {Pressable, StyleSheet, Text, View} from 'react-native';
import {useRouter} from 'expo-router';
import {colors} from '@/constants/theme';

export default function PageHeader({title, back = false, action}: {title: string; back?: boolean; action?: React.ReactNode}) {
  const router = useRouter();
  return <View style={styles.header}>{back ? <Pressable onPress={() => router.back()} style={styles.icon}><Text style={styles.iconText}>‹</Text></Pressable> : <View style={styles.logo}><Text style={styles.logoText}>tj</Text></View>}<Text numberOfLines={1} style={styles.title}>{title}</Text><View style={styles.action}>{action ?? <Text style={{fontSize: 18}}>♧</Text>}</View></View>;
}
const styles = StyleSheet.create({header: {height: 64, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 18, backgroundColor: colors.white, borderBottomWidth: 1, borderBottomColor: colors.line, gap: 12}, logo: {width: 34, height: 34, borderRadius: 10, backgroundColor: colors.pine, alignItems: 'center', justifyContent: 'center'}, logoText: {color: colors.white, fontWeight: '900', fontSize: 16}, icon: {width: 36, height: 36, borderRadius: 18, backgroundColor: colors.cream, alignItems: 'center', justifyContent: 'center'}, iconText: {fontSize: 28, color: colors.ink, marginTop: -3}, title: {flex: 1, minWidth: 0, fontSize: 18, color: colors.ink, fontWeight: '800'}, action: {minWidth: 36, minHeight: 36, flexShrink: 0, alignItems: 'center', justifyContent: 'center'}});
