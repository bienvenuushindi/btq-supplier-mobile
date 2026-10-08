import {Alert, Image, Pressable, StyleSheet, Text, View} from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import {colors} from '@/constants/theme';

export type PhotoAsset = {uri: string; fileName?: string | null; mimeType?: string | null};

export default function PhotoAttachments({photos, onChange, title = 'Photos'}: {photos: PhotoAsset[]; onChange: (photos: PhotoAsset[]) => void; title?: string}) {
  const addAssets = (assets: ImagePicker.ImagePickerAsset[]) => onChange([...photos, ...assets.slice(0, 6 - photos.length).map(({uri, fileName, mimeType}) => ({uri, fileName, mimeType}))]);
  const gallery = async () => {
    try {
      const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!permission.granted) return Alert.alert('Gallery permission needed', 'Allow photo library access in your device settings to attach existing photos.');
      const result = await ImagePicker.launchImageLibraryAsync({mediaTypes: ['images'], allowsMultipleSelection: true, quality: .8, selectionLimit: Math.max(1, 6 - photos.length)});
      if (!result.canceled) addAssets(result.assets);
    } catch {
      Alert.alert('Could not open gallery', 'Please try again or take a photo with the camera.');
    }
  };
  const camera = async () => {
    try {
      const permission = await ImagePicker.requestCameraPermissionsAsync();
      if (!permission.granted) return Alert.alert('Camera permission needed', 'Allow camera access in your device settings to take a photo.');
      const result = await ImagePicker.launchCameraAsync({mediaTypes: ['images'], quality: .8});
      if (!result.canceled) addAssets(result.assets);
    } catch {
      Alert.alert('Could not open camera', 'Please try again or choose a photo from your gallery.');
    }
  };
  return <View style={styles.wrapper}><Text style={styles.title}>{title}</Text><Text style={styles.help}>Attach up to 6 photos from your gallery or camera.</Text>{photos.length ? <View style={styles.previews}>{photos.map((photo, index) => <View key={`${photo.uri}-${index}`}><Image source={{uri: photo.uri}} style={styles.preview}/><Pressable accessibilityRole="button" accessibilityLabel={`Remove photo ${index + 1}`} onPress={() => onChange(photos.filter((_, itemIndex) => itemIndex !== index))} style={styles.remove}><Text style={styles.removeText}>×</Text></Pressable></View>)}</View> : null}<View style={styles.actions}><Pressable disabled={photos.length >= 6} onPress={gallery} style={styles.action}><Text style={styles.actionText}>▧ Gallery</Text></Pressable><Pressable disabled={photos.length >= 6} onPress={camera} style={styles.action}><Text style={styles.actionText}>◉ Camera</Text></Pressable></View></View>;
}

const styles = StyleSheet.create({wrapper: {gap: 8}, title: {fontSize: 13, color: colors.ink, fontWeight: '800'}, help: {fontSize: 11, color: colors.muted}, previews: {flexDirection: 'row', flexWrap: 'wrap', gap: 9}, preview: {width: 70, height: 70, borderRadius: 12, backgroundColor: colors.line}, remove: {position: 'absolute', right: -5, top: -5, width: 22, height: 22, borderRadius: 11, backgroundColor: colors.red, alignItems: 'center', justifyContent: 'center'}, removeText: {color: colors.white, fontSize: 17, lineHeight: 19, fontWeight: '900'}, actions: {flexDirection: 'row', gap: 9}, action: {flex: 1, minHeight: 44, borderRadius: 12, backgroundColor: colors.mint, alignItems: 'center', justifyContent: 'center'}, actionText: {fontSize: 12, color: colors.pine, fontWeight: '900'}});
