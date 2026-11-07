import {Tabs} from 'expo-router';
import {Text} from 'react-native';
import {colors} from '@/constants/theme';
import {useAuth} from '@/context/auth-context';
import {userRole} from '@/lib/roles';

const icons: Record<string, string> = {index: '⌂', products: '▦', categories: '☷', requisitions: '▤', suppliers: '♙', more: '•••'};
export default function TabLayout() { const {user} = useAuth(); const showSuppliers = Boolean(user) && userRole(user) !== 'supplier'; return <Tabs screenOptions={({route}) => ({headerShown: false, tabBarActiveTintColor: colors.pine, tabBarInactiveTintColor: '#849087', tabBarStyle: {height: 68, paddingTop: 7, paddingBottom: 8, borderTopColor: colors.line, backgroundColor: colors.white}, tabBarLabelStyle: {fontSize: 10, fontWeight: '700'}, tabBarIcon: ({color}) => <Text style={{fontSize: 20, color}}>{icons[route.name] || '•'}</Text>})}><Tabs.Screen name="index" options={{title: 'Dashboard'}}/><Tabs.Screen name="products" options={{title: 'Products'}}/><Tabs.Screen name="categories" options={{title: 'Categories'}}/><Tabs.Screen name="requisitions" options={{title: 'Requisitions'}}/><Tabs.Screen name="suppliers" options={{title: 'Suppliers', href: showSuppliers ? '/suppliers' : null}}/><Tabs.Screen name="more" options={{title: 'More'}}/></Tabs>; }
