import { deleteKey, loadKey, saveKey } from './key';

const mockStore = new Map<string, string>();
jest.mock('expo-secure-store', () => ({
  setItemAsync: async (k: string, v: string) => void mockStore.set(k, v),
  getItemAsync: async (k: string) => mockStore.get(k) ?? null,
  deleteItemAsync: async (k: string) => void mockStore.delete(k),
}));

beforeEach(() => mockStore.clear());

test('앞뒤 공백과 줄바꿈을 지우고 저장하고, 지울 수 있다', async () => {
  await saveKey('  ou-abc123\n');
  expect(await loadKey()).toBe('ou-abc123');
  await deleteKey();
  expect(await loadKey()).toBeNull();
});

test.each(['', 'sk-abc', 'ou-', 'ou-abc def', 'ou-abc\nou-def', 'ou-가나다'])('잘못된 키 %j는 거절하고 기존 키를 지킨다', async (bad) => {
  await saveKey('ou-old');
  await expect(saveKey(bad)).rejects.toThrow('ou-');
  expect(await loadKey()).toBe('ou-old');
});
