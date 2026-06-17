import { useState } from 'react';
import { Plus, Trash2, Image, AlertTriangle } from 'lucide-react';
import type { Vehicle, RepairHistory } from '../../types';
import { FormField, Input, Button, Textarea } from '../common/FormField';
import { formatDate, formatYen } from '../../utils/dateUtils';
import { repairRepository } from '../../repositories/historyRepository';

interface Props {
  vehicle: Vehicle | null;
  histories: RepairHistory[];
  allHistories: RepairHistory[];
  onUpdate: (histories: RepairHistory[]) => void;
}

export const RepairHistoryTab = ({ vehicle, histories, allHistories, onUpdate }: Props) => {
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ repair_date: '', repair_detail: '', repair_cost: '', vendor_name: '', notes: '' });
  const [saving, setSaving] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});

  const sorted = [...histories].sort((a, b) => b.repair_date.localeCompare(a.repair_date));
  const total = sorted.reduce((sum, r) => sum + r.repair_cost, 0);
  const missingDocs = sorted.filter(r => !r.estimate_image_url && !r.invoice_image_url && !r.receipt_image_url);

  const validate = () => {
    const e: Record<string, string> = {};
    if (!form.repair_date) e.repair_date = '修理日は必須です';
    if (!form.repair_detail.trim()) e.repair_detail = '修理内容は必須です';
    if (!form.repair_cost || Number(form.repair_cost) <= 0) e.repair_cost = '修理金額を入力してください';
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const save = async () => {
    if (!vehicle) return;
    if (!validate()) return;
    setSaving(true);
    try {
      const newRecord = await repairRepository.create({
        vehicle_id: vehicle.id,
        repair_date: form.repair_date,
        repair_detail: form.repair_detail,
        repair_cost: Number(form.repair_cost),
        vendor_name: form.vendor_name || null,
        estimate_image_url: null,
        invoice_image_url: null,
        receipt_image_url: null,
        notes: form.notes || null,
      });
      onUpdate([...allHistories, newRecord]);
      setForm({ repair_date: '', repair_detail: '', repair_cost: '', vendor_name: '', notes: '' });
      setShowForm(false);
    } catch (e) {
      alert(`保存に失敗しました: ${e}`);
    } finally {
      setSaving(false);
    }
  };

  const deleteRecord = async (id: string) => {
    if (!confirm('この修理履歴を削除しますか？')) return;
    await repairRepository.delete(id);
    onUpdate(allHistories.filter(r => r.id !== id));
  };

  if (!vehicle) return <div className="flex items-center justify-center h-full text-gray-400 text-sm">車両を選択してください</div>;

  return (
    <div className="flex flex-col h-full">
      <div className="flex items-center justify-between px-3 py-2 border-b border-gray-100">
        <div className="text-xs text-gray-500 space-x-3">
          <span>{sorted.length}件</span>
          <span className="font-medium text-gray-700">合計: {formatYen(total)}</span>
          {missingDocs.length > 0 && (
            <span className="inline-flex items-center gap-0.5 text-amber-600"><AlertTriangle size={11} />書類未添付 {missingDocs.length}件</span>
          )}
        </div>
        <Button size="sm" onClick={() => setShowForm(!showForm)}>
          <Plus size={13} /> 修理記録を追加
        </Button>
      </div>

      {showForm && (
        <div className="px-3 py-3 border-b border-blue-100 bg-blue-50">
          <h4 className="text-xs font-semibold text-blue-800 mb-2">修理記録を追加</h4>
          <div className="grid grid-cols-2 gap-2">
            <FormField label="修理日" required error={errors.repair_date}>
              <Input type="date" value={form.repair_date} onChange={e => setForm(p => ({ ...p, repair_date: e.target.value }))} error={!!errors.repair_date} />
            </FormField>
            <FormField label="修理金額（円）" required error={errors.repair_cost}>
              <Input type="number" value={form.repair_cost} onChange={e => setForm(p => ({ ...p, repair_cost: e.target.value }))} placeholder="例：35000" min={0} error={!!errors.repair_cost} />
            </FormField>
            <FormField label="修理内容" required error={errors.repair_detail}>
              <Input value={form.repair_detail} onChange={e => setForm(p => ({ ...p, repair_detail: e.target.value }))} placeholder="例：ブレーキパッド交換" error={!!errors.repair_detail} />
            </FormField>
            <FormField label="修理業者">
              <Input value={form.vendor_name} onChange={e => setForm(p => ({ ...p, vendor_name: e.target.value }))} />
            </FormField>
            <div className="col-span-2">
              <FormField label="備考">
                <Textarea value={form.notes} onChange={e => setForm(p => ({ ...p, notes: e.target.value }))} rows={2} />
              </FormField>
            </div>
          </div>
          <p className="mt-1.5 text-xs text-amber-600 flex items-center gap-1"><AlertTriangle size={11} />書類画像はSupabase設定後に添付できます</p>
          <div className="flex gap-2 mt-2">
            <Button size="sm" onClick={save} loading={saving}>保存</Button>
            <Button size="sm" variant="secondary" onClick={() => { setShowForm(false); setErrors({}); }}>キャンセル</Button>
          </div>
        </div>
      )}

      <div className="flex-1 overflow-y-auto scrollbar-thin">
        {sorted.length === 0 ? (
          <div className="flex items-center justify-center h-24 text-gray-400 text-sm">修理履歴がありません</div>
        ) : (
          <table className="w-full text-xs">
            <thead className="bg-gray-50 sticky top-0">
              <tr>
                <th className="text-left px-3 py-2 text-gray-500 font-medium">修理日</th>
                <th className="text-left px-3 py-2 text-gray-500 font-medium">修理内容</th>
                <th className="text-right px-3 py-2 text-gray-500 font-medium">金額</th>
                <th className="text-left px-3 py-2 text-gray-500 font-medium">業者</th>
                <th className="text-center px-3 py-2 text-gray-500 font-medium">書類</th>
                <th className="px-2 py-2"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {sorted.map(r => (
                <tr key={r.id} className="hover:bg-gray-50">
                  <td className="px-3 py-2">{formatDate(r.repair_date)}</td>
                  <td className="px-3 py-2 max-w-32">
                    <div className="truncate">{r.repair_detail}</div>
                    {r.notes && <div className="text-gray-400 truncate">{r.notes}</div>}
                  </td>
                  <td className="px-3 py-2 text-right font-medium">{formatYen(r.repair_cost)}</td>
                  <td className="px-3 py-2 text-gray-600">{r.vendor_name ?? '-'}</td>
                  <td className="px-3 py-2 text-center">
                    {r.receipt_image_url || r.invoice_image_url || r.estimate_image_url
                      ? <Image size={13} className="inline text-blue-500" />
                      : <span className="inline-flex items-center text-amber-500"><AlertTriangle size={13} /></span>
                    }
                  </td>
                  <td className="px-2 py-2">
                    <button onClick={() => deleteRecord(r.id)} className="p-1 text-gray-400 hover:text-red-600 rounded">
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
