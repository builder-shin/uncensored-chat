import * as SecureStore from 'expo-secure-store';

const NAME = 'api-key';

export async function saveKey(raw: string) {
  const key = raw.trim();
  if (!/^ou-[\x21-\x7e]+$/.test(key)) throw new Error('ou-로 시작하는 API 키를 공백 없이 넣어 주세요.');
  await SecureStore.setItemAsync(NAME, key);
}

export const loadKey = () => SecureStore.getItemAsync(NAME);
export const deleteKey = () => SecureStore.deleteItemAsync(NAME);
