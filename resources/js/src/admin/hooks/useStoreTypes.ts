import { useCallback, useEffect, useState } from 'react';
import { storeTypesApi as api, type StoreType, type StoreTypeInput } from '../api/storeTypes';

const message = (e: unknown) => (e instanceof Error ? e.message : 'حدث خطأ، حاول مرة أخرى');

/** كل منطق الأقسام. العمليات بترمي Error عند الفشل والصفحة هي اللي تعرضه. */
export function useStoreTypes() {
  const [items, setItems] = useState<StoreType[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [reordering, setReordering] = useState(false);

  const reload = useCallback(async () => {
    setError('');
    try {
      setItems(await api.list());
    } catch (e) {
      setError(message(e));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    reload();
  }, [reload]);

  const replace = (next: StoreType) => setItems((list) => list.map((x) => (x.id === next.id ? next : x)));

  const create = async (input: StoreTypeInput) => {
    const created = await api.create(input);
    setItems((list) => [...list, created]);
  };

  const update = async (id: number, input: StoreTypeInput) => replace(await api.update(id, input));

  // تحديث فوري في الواجهة، ولو السيرفر رفض بنرجّع القيمة
  const toggle = async (item: StoreType, is_active: boolean) => {
    replace({ ...item, is_active });
    try {
      replace(await api.update(item.id, { is_active }));
    } catch (e) {
      replace(item);
      throw e;
    }
  };

  const remove = async (id: number) => {
    await api.remove(id);
    setItems((list) => list.filter((x) => x.id !== id));
  };

  const move = async (i: number, d: -1 | 1) => {
    if (reordering) return;
    const next = [...items];
    [next[i], next[i + d]] = [next[i + d], next[i]];
    setItems(next);
    setReordering(true);
    try {
      await api.reorder(next.map((x) => x.id));
    } catch (e) {
      await reload();
      throw e;
    } finally {
      setReordering(false);
    }
  };

  return { items, loading, error, reordering, reload, create, update, toggle, remove, move };
}
