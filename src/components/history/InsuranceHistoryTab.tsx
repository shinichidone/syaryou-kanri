import { useState } from 'react';
import { Plus, Trash2, AlertTriangle } from 'lucide-react';
import type { Vehicle, InsuranceHistory } from '../../types';
import { FormField, Input, Button, Textarea } from '../common/FormField';
import { formatDate, formatYen } from '../../utils/dateUtils';
import { insuranceRepository } from '../../repositories/historyRepository';

interface Props {
  vehicle: Vehicle | null;
  histories: InsuranceHistory[];
  allHistories: InsuranceHistory[];
  onUpdate: (histories: InsuranceHistory[]) => void;
}

export const InsuranceHistoryTab = ({ vehicle, histories, allHistories, onUpdate }: Props) => {
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ insurance_company: '', insurance_start_date: '', insurance_expiry_date: '', annual_premium: '', coverage_memo: '', notes: '' });
  const [saving, setSaving] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});

  const sorted = [...histories].sort((a, b) => b.insurance_start_date.localeCompare(a.insurance_start_date));
  const totalPremium = sorted.reduce((sum, i) => sum + i.annual_premium, 0);

  const validate = () => {
    const e: Record<string, string> = {};
    if (!form.insurance_company.trim()) e.insurance_company = '保険会社は必須です';
    if (!form.insurance_start_date) e.insurance_start_date = '保険開始日は必須です';
    if (!form.insurance_expiry_date) e.insurance_expiry_date = '保険満了日は必須です';
    if (!form.annual_premium || Number(form.annual_premium) <= 0) e.annual_premium = '保険料を入力してください';
    if (form.insurance_start_date && form.insurance_expiry_date && form.insurance_start_date >= form.insurance_expiry_date) {
      e.insurance_expiry_date = '保険開始日より後の日付を入力してください';
    }
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const save = async () => {
    if (!vehicle) return;
    if (!validate()) return;
    setSaving(true);
    try {
      const newRecord = await insuranceRepository.create({
        vehicle_id: vehicle.id,
        insurance_company: form.insurance_company,
        insurance_start_date: form.insurance_start_date,
        insurance_expiry_date: form.insurance_expiry_date,
        annual_premium: Number(form.annual_premium),
        coverage_memo: form.coverage_memo || null,
        insurance_document_url: null,
        notes: form.notes || null,
      });
      onUpdate([...allHistories, newRecord]);
      setForm({ insurance_company: '', insurance_start_date: '', insurance_expiry_date: '', annual_premium: '', coverage_memo: '', notes: '' });
      setShowForm(false);
    } catch (e) {
      alert(`保存に失敗しました: ${e}`);
    } finally {
      setSaving(false);
    }
  };

  const deleteRecord = async (id: string) => {
    if (!confirm('この保険料履歴を削除しますか？')) return;
    await insuranceRepository.delete(id);
    onUpdate(allHistories.filter(i => i.id !== id));
  };

  if (!vehicle) return <div className="flex items-center justify-center h-full text-gray-400 text-sm">車両を選択してください</div>;

  return (
    <div className="flex flex-col h-full">
      <div className="flex items-center justify-between px-3 py-2 border-b border-gray-100">
        <div className="text-xs text-gray-500 space-x-3">
          <span>{sorted.length}件</span>
          <span className="font-medium text-gray-700">累計: {formatYen(totalPremium)}</span>
        </div>
        <Button size="sm" onClick={() => setShowForm(!showForm)}>
          <Plus size={13} /> 保険料を追加
        </Button>
      </div>

      {showForm && (
        <div className="px-3 py-3 border-b border-blue-100 bg-blue-50">
          <h4 className="text-xs font-semibold text-blue-800 mb-2">保険料記録を追加</h4>
          <div className="grid grid-cols-2 gap-2">
            <FormField label="保険会社" required error={errors.insurance_company}>
              <Input value={form.insurance_company} onChange={e => setForm(p => ({ ...p, insurance_company: e.target.value }))} error={!!errors.insurance_company} />
            </FormField>
            <FormField label="年間保険料（円）" required error={errors.annual_premium}>
              <Input type="number" value={form.annual_premium} onChange={e => setForm(p => ({ ...p, annual_premium: e.target.value }))} placeholder="例：85000" min={0} error={!!errors.annual_premium} />
            </FormField>
            <FormField label="保険開始日" required error={errors.insurance_start_date}>
              <Input type="date" value={form.insurance_start_date} onChange={e => setForm(p => ({ ...p, insurance_start_date: e.target.value }))} error={!!errors.insurance_start_date} />
            </FormField>
            <FormField label="保険満了日" required error={errors.insurance_expiry_date}>
              <Input type="date" value={form.insurance_expiry_date} onChange={e => setForm(p => ({ ...p, insurance_expiry_date: e.target.value }))} error={!!errors.insurance_expiry_date} />
            </FormField>
            <div className="col-span-2">
              <FormField label="補償内容メモ">
                <Textarea value={form.coverage_memo} onChange={e => setForm(p => ({ ...p, coverage_memo: e.target.value }))} rows={2} placeholder="例：対人・対物無制限、車両保険あり" />
              </FormField>
            </div>
          </div>
          <p className="mt-1.5 text-xs text-amber-600 flex items-center gap-1"><AlertTriangle size={11} />保険証券画像はSupabase設定後に添付できます</p>
          <div className="flex gap-2 mt-2">
            <Button size="sm" onClick={save} loading={saving}>保存</Button>
            <Button size="sm" variant="secondary" onClick={() => { setShowForm(false); setErrors({}); }}>キャンセル</Button>
          </div>
        </div>
      )}

      <div className="flex-1 overflow-y-auto scrollbar-thin">
        {sorted.length === 0 ? (
          <div className="flex items-center justify-center h-24 text-gray-400 text-sm">保険料の記録がありません</div>
        ) : (
          <table className="w-full text-xs">
            <thead className="bg-gray-50 sticky top-0">
              <tr>
                <th className="text-left px-3 py-2 text-gray-500 font-medium">保険会社</th>
                <th className="text-left px-3 py-2 text-gray-500 font-medium">保険期間</th>
                <th className="text-right px-3 py-2 text-gray-500 font-medium">年間保険料</th>
                <th className="text-left px-3 py-2 text-gray-500 font-medium">補償内容</th>
                <th className="px-2 py-2"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {sorted.map(i => (
                <tr key={i.id} className="hover:bg-gray-50">
                  <td className="px-3 py-2 font-medium">{i.insurance_company}</td>
                  <td className="px-3 py-2 text-gray-600">{formatDate(i.insurance_start_date)} 〜 {formatDate(i.insurance_expiry_date)}</td>
                  <td className="px-3 py-2 text-right font-medium">{formatYen(i.annual_premium)}</td>
                  <td className="px-3 py-2 text-gray-500 max-w-24"><div className="truncate">{i.coverage_memo ?? '-'}</div></td>
                  <td className="px-2 py-2">
                    <button onClick={() => deleteRecord(i.id)} className="p-1 text-gray-400 hover:text-red-600 rounded">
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
