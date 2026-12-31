import { useEffect, useState } from 'react';
import { fetchBalance } from '@/lib/api';
import { loadKey } from '@/lib/key';

/** active가 켜질 때마다 잔액을 새로 읽어 보여 줄 문구로 돌려준다. */
export function useBalance(active: unknown) {
  const [text, setText] = useState('');
  useEffect(() => {
    if (!active) return;
    let current = true;
    setText('잔액 확인 중');
    (async () => {
      const key = await loadKey();
      return key ? `잔액 $${(await fetchBalance(key)).toFixed(2)}` : 'API 키 없음';
    })()
      .catch((e) => (e.status === 401 ? 'API 키가 맞지 않습니다' : '잔액을 읽지 못했습니다'))
      .then((t) => current && setText(t));
    return () => {
      current = false;
    };
  }, [active]);
  return text;
}
