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
export async function pickImages(limit: number): Promise<string[]> {
  const picked = await launchImageLibraryAsync({ mediaTypes: ['images'], allowsMultipleSelection: limit > 1, selectionLimit: limit });
  const urls: string[] = [];
  for (const { uri, width, height } of (picked.assets ?? []).slice(0, limit)) {
    const context = ImageManipulator.manipulate(uri);
    if (Math.max(width, height) > MAX_SIDE) context.resize(width > height ? { width: MAX_SIDE } : { height: MAX_SIDE });
    const saved = await (await context.renderAsync()).saveAsync({ format: SaveFormat.JPEG, compress: 0.8, base64: true });
    urls.push(`data:image/jpeg;base64,${saved.base64}`);
    // 대화를 지워도 사진 사본이 캐시에 남지 않게 한다.
    remove(uri);
    remove(saved.uri);
  }
  return urls;
}
