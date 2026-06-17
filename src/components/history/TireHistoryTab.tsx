import { useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import type { Vehicle, TireHistory } from '../../types';
import { TIRE_EXCHANGE_TYPES } from '../../types';
import { FormField, Input, Select, Button, Textarea } from '../common/FormField';
import { formatDate, formatYen } from '../../utils/dateUtils';
import { tireRepository } from '../../repositories/historyRepository';

interface Props {
  vehicle: Vehicle | null;
  histories: TireHistory[];
  allHistories: TireHistory[];
  onUpdate: (histories: TireHistory[]) => void;
}

export const TireHistoryTab = ({ vehicle, histories, allHistories, onUpdate }: Props) => {
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ exchange_date: '', exchange_detail: TIRE_EXCHANGE_TYPES[0] as string, cost: '', vendor_name: '', notes: '' });
  const [saving, setSaving] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});

  const sorted = [...histories].sort((a, b) => b.exchange_date.localeCompare(a.exchange_date));

  const validate = () => {
    const e: Record<string, string> = {};
    if (!form.exchange_date) e.exchange_date = '交換日は必須です';
    if (!form.exchange_detail) e.exchange_detail = '交換内容は必須です';
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const save = async () => {
    if (!vehicle) return;
    if (!validate()) return;
    setSaving(true);
    try {
      const newRecord = await tireRepository.create({
        vehicle_id: vehicle.id,
        exchange_date: form.exchange_date,
        exchange_detail: form.exchange_detail as TireHistory['exchange_detail'],
        cost: form.cost ? Number(form.cost) : null,
        vendor_name: form.vendor_name || null,
        document_image_url: null,
        notes: form.notes || null,
      });
      onUpdate([...allHistories, newRecord]);
      setForm({ exchange_date: '', exchange_detail: TIRE_EXCHANGE_TYPES[0], cost: '', vendor_name: '', notes: '' });
      setShowForm(false);
    } catch (e) {
      alert(`保存に失敗しました: ${e}`);
    } finally {
      setSaving(false);
    }
  };

  const deleteRecord = async (id: string) => {
    if (!confirm('このタイヤ交換履歴を削除しますか？')) return;
    await tireRepository.delete(id);
    onUpdate(allHistories.filter(t => t.id !== id));
  };

  if (!vehicle) return <div className="flex items-center justify-center h-full text-gray-400 text-sm">車両を選択してください</div>;

  return (
    <div className="flex flex-col h-full">
      <div className="flex items-center justify-between px-3 py-2 border-b border-gray-100">
        <span className="text-xs text-gray-500">{sorted.length}件の記録</span>
        <Button size="sm" onClick={() => setShowForm(!showForm)}>
          <Plus size={13} /> タイヤ交換記録を追加
        </Button>
      </div>

      {showForm && (
        <div className="px-3 py-3 border-b border-blue-100 bg-blue-50">
          <h4 className="text-xs font-semibold text-blue-800 mb-2">タイヤ交換記録を追加</h4>
          <div className="grid grid-cols-2 gap-2">
            <FormField label="交換日" required error={errors.exchange_date}>
              <Input type="date" value={form.exchange_date} onChange={e => setForm(p => ({ ...p, exchange_date: e.target.value }))} error={!!errors.exchange_date} />
            </FormField>
            <FormField label="交換内容" required error={errors.exchange_detail}>
              <Select value={form.exchange_detail} onChange={e => setForm(p => ({ ...p, exchange_detail: e.target.value }))}>
                {TIRE_EXCHANGE_TYPES.map(t => <option key={t} value={t}>{t}</option>)}
              </Select>
            </FormField>
            <FormField label="金額（円）">
              <Input type="number" value={form.cost} onChange={e => setForm(p => ({ ...p, cost: e.target.value }))} placeholder="例：60000" min={0} />
            </FormField>
            <FormField label="業者名">
              <Input value={form.vendor_name} onChange={e => setForm(p => ({ ...p, vendor_name: e.target.value }))} />
            </FormField>
            <div className="col-span-2">
              <FormField label="備考">
                <Textarea value={form.notes} onChange={e => setForm(p => ({ ...p, notes: e.target.value }))} rows={2} />
              </FormField>
            </div>
          </div>
          <div className="flex gap-2 mt-2">
            <Button size="sm" onClick={save} loading={saving}>保存</Button>
            <Button size="sm" variant="secondary" onClick={() => { setShowForm(false); setErrors({}); }}>キャンセル</Button>
          </div>
        </div>
      )}

      <div className="flex-1 overflow-y-auto scrollbar-thin">
        {sorted.length === 0 ? (
          <div className="flex items-center justify-center h-24 text-gray-400 text-sm">タイヤ交換履歴がありません</div>
        ) : (
          <table className="w-full text-xs">
            <thead className="bg-gray-50 sticky top-0">
              <tr>
                <th className="text-left px-3 py-2 text-gray-500 font-medium">交換日</th>
                <th className="text-left px-3 py-2 text-gray-500 font-medium">交換内容</th>
                <th className="text-right px-3 py-2 text-gray-500 font-medium">金額</th>
                <th className="text-left px-3 py-2 text-gray-500 font-medium">業者</th>
                <th className="px-2 py-2"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {sorted.map(t => (
                <tr key={t.id} className="hover:bg-gray-50">
                  <td className="px-3 py-2">{formatDate(t.exchange_date)}</td>
                  <td className="px-3 py-2 font-medium">{t.exchange_detail}</td>
                  <td className="px-3 py-2 text-right">{t.cost != null ? formatYen(t.cost) : '-'}</td>
                  <td className="px-3 py-2 text-gray-600">{t.vendor_name ?? '-'}</td>
                  <td className="px-2 py-2">
                    <button onClick={() => deleteRecord(t.id)} className="p-1 text-gray-400 hover:text-red-600 rounded">
                      <Trash2 size={12} />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
};
