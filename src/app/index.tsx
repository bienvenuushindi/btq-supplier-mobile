import {Redirect} from 'expo-router';
import {useAuth} from '@/context/auth-context';
import {LoadingState} from '@/components/ui';
export default function Index() { const {token, loading} = useAuth(); if (loading) return <LoadingState/>; return <Redirect href={token ? '/(tabs)' : '/login'}/>; }
