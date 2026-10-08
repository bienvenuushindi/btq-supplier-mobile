import {useState} from 'react';
import {Image, Pressable, StyleSheet, Text, View} from 'react-native';
import {colors} from '@/constants/theme';
import {Badge} from './ui';

export default function ListRow({title, subtitle, meta, image, badge, badgeTone, onPress}: {title: string; subtitle?: string; meta?: string; image?: string; badge?: string; badgeTone?: any; onPress?: () => void}) {
  return <Pressable onPress={onPress} style={({pressed}) => [styles.row, pressed && {opacity: .68}]}><RowImage key={image || 'placeholder'} image={image}/><View style={{flex: 1, gap: 3}}><Text numberOfLines={2} style={styles.title}>{title}</Text>{subtitle ? <Text numberOfLines={1} style={styles.subtitle}>{subtitle}</Text> : null}{badge ? <Badge label={badge} tone={badgeTone}/> : null}{meta ? <Text numberOfLines={1} style={styles.meta}>{meta}</Text> : null}</View><Text style={styles.chevron}>›</Text></Pressable>;
}

function RowImage({image}: {image?: string}) {
  const [failed, setFailed] = useState(false);
  return image && !failed ? <Image source={{uri: image}} style={styles.image} onError={() => setFailed(true)}/> : <View style={styles.placeholder}><Text style={{fontSize: 18}}>▦</Text></View>;
}
const styles = StyleSheet.create({row: {minHeight: 82, flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: colors.line}, image: {width: 52, height: 52, borderRadius: 12, backgroundColor: colors.cream}, placeholder: {width: 52, height: 52, borderRadius: 12, backgroundColor: colors.mint, alignItems: 'center', justifyContent: 'center'}, title: {fontSize: 14, color: colors.ink, fontWeight: '800'}, subtitle: {fontSize: 12, color: colors.muted}, meta: {fontSize: 11, color: colors.muted}, chevron: {fontSize: 24, color: '#A3ACA6'}});
