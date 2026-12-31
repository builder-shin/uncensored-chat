import { File } from 'expo-file-system';
import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';
import { launchImageLibraryAsync } from 'expo-image-picker';

export const MAX_IMAGES = 4;
const MAX_SIDE = 1536;

const remove = (uri: string) => {
  try {
    new File(uri).delete();
  } catch {}
};

/** 갤러리에서 고른 사진을 줄여 data URL로 돌려준다. 다시 저장하면서 위치 정보도 지워진다. */
export async function pickImages(limit: number): Promise<{ urls: string[]; failed: boolean }> {
  const picked = await launchImageLibraryAsync({ mediaTypes: ['images'], allowsMultipleSelection: limit > 1, selectionLimit: limit });
  const urls: string[] = [];
  let failed = false;
  for (const [i, { uri }] of (picked.assets ?? []).entries()) {
    try {
      if (i >= limit) continue;
      // 원본 크기로 펼치면 5천만 화소 사진에서 메모리가 모자라므로 읽을 때부터 줄인다.
      const context = ImageManipulator.manipulate(uri, { maxWidth: MAX_SIDE, maxHeight: MAX_SIDE });
      const image = await context.renderAsync();
      const saved = await image.saveAsync({ format: SaveFormat.JPEG, compress: 0.8, base64: true });
      image.release();
      context.release();
      remove(saved.uri);
      urls.push(`data:image/jpeg;base64,${saved.base64}`);
    } catch {
      failed = true;
    } finally {
      // 대화를 지워도 사진 사본이 캐시에 남지 않게 한다.
      remove(uri);
    }
  }
  return { urls, failed };
}
