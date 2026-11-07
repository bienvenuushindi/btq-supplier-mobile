import {SafeAreaView} from 'react-native-safe-area-context';
import {useState} from 'react';
import {Pressable, Text, View} from 'react-native';
import {useLocalSearchParams} from 'expo-router';
import ProductsScreen from '@/app/(tabs)/products';
import MarketScreen from '@/app/market';
import {colors} from '@/constants/theme';
import {useAuth} from '@/context/auth-context';
import {isAdmin} from '@/lib/roles';
import PageHeader from '@/components/page-header';
import {useApiData} from '@/hooks/use-api-data';
import {endpoints} from '@/lib/api';
import type {Category} from '@/types';

export default function CategoryProductsScreen() {
  const {id} = useLocalSearchParams<{id: string}>(); const [tab, setTab] = useState('selected'); const {user} = useAuth();
  const categories = useApiData<Category[]>(endpoints.categoryCatalog, []);
  const name = categories.data.find((category) => String(category.id) === id)?.name || 'Category products';
  return <SafeAreaView style={{flex: 1, backgroundColor: colors.white}}>
    <PageHeader title={name} back/>
    {!isAdmin(user) && <View style={{flexDirection: 'row', gap: 8, padding: 14}}>{['selected', 'market'].map((value) => <Pressable key={value} accessibilityRole="tab" accessibilityState={{selected: tab === value}} onPress={() => setTab(value)} style={{borderRadius: 20, padding: 12, backgroundColor: tab === value ? colors.pine : '#F1F3F1'}}><Text style={{color: tab === value ? colors.white : colors.ink, fontWeight: '700'}}>{value === 'selected' ? 'Selected in shop' : 'Available on market'}</Text></Pressable>)}</View>}
    {tab === 'selected' ? <ProductsScreen key={id} categoryId={id} embedded/> : <MarketScreen key={id} categoryId={id} embedded/>}
  </SafeAreaView>;
}
