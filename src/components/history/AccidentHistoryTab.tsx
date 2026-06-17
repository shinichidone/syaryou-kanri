import { useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import type { Vehicle, AccidentHistory } from '../../types';
import { FormField, Input, Select, Button, Textarea } from '../common/FormField';
import { formatDate, formatYen } from '../../utils/dateUtils';
import { accidentRepository } from '../../repositories/historyRepository';

interface Props {
  vehicle: Vehicle | null;
  histories: AccidentHistory[];
  allHistories: AccidentHistory[];
  onUpdate: (histories: AccidentHistory[]) => void;
}

export const AccidentHistoryTab = ({ vehicle, histories, allHistories, onUpdate }: Props) => {
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({
    accident_date: '', accident_detail: '', location: '', driver_name: '',
    has_counterparty: 'false', has_repair: 'false', repair_cost: '',
    used_insurance: 'false', notes: '',
  });
  const [saving, setSaving] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});

  const sorted = [...histories].sort((a, b) => b.accident_date.localeCompare(a.accident_date));

  const validate = () => {
    const e: Record<string, string> = {};
    if (!form.accident_date) e.accident_date = '事故日は必須です';
    if (!form.accident_detail.trim()) e.accident_detail = '事故内容は必須です';
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const save = async () => {
    if (!vehicle) return;
    if (!validate()) return;
    setSaving(true);
    try {
      const hasRepair = form.has_repair === 'true';
      const newRecord = await accidentRepository.create({
        vehicle_id: vehicle.id,
        accident_date: form.accident_date,
        accident_detail: form.accident_detail,
        location: form.location || null,
        driver_name: form.driver_name || null,
        has_counterparty: form.has_counterparty === 'true',
        has_repair: hasRepair,
        repair_cost: hasRepair && form.repair_cost ? Number(form.repair_cost) : null,
        used_insurance: form.used_insurance === 'true',
        accident_image_url: null,
        notes: form.notes || null,
      });
      onUpdate([...allHistories, newRecord]);
      setForm({ accident_date: '', accident_detail: '', location: '', driver_name: '', has_counterparty: 'false', has_repair: 'false', repair_cost: '', used_insurance: 'false', notes: '' });
      setShowForm(false);
    } catch (e) {
      alert(`保存に失敗しました: ${e}`);
    } finally {
      setSaving(false);
    }
  };

  const deleteRecord = async (id: string) => {
    if (!confirm('この事故履歴を削除しますか？')) return;
    await accidentRepository.delete(id);
    onUpdate(allHistories.filter(a => a.id !== id));
  };

  if (!vehicle) return <div className="flex items-center justify-center h-full text-gray-400 text-sm">車両を選択してください</div>;

  return (
    <div className="flex flex-col h-full">
      <div className="flex items-center justify-between px-3 py-2 border-b border-gray-100">
        <span className="text-xs text-gray-500">{sorted.length}件の記録</span>
        <Button size="sm" onClick={() => setShowForm(!showForm)}>
          <Plus size={13} /> 事故記録を追加
        </Button>
      </div>

      {showForm && (
        <div className="px-3 py-3 border-b border-blue-100 bg-blue-50">
          <h4 className="text-xs font-semibold text-blue-800 mb-2">事故記録を追加</h4>
          <div className="grid grid-cols-2 gap-2">
            <FormField label="事故日" required error={errors.accident_date}>
              <Input type="date" value={form.accident_date} onChange={e => setForm(p => ({ ...p, accident_date: e.target.value }))} error={!!errors.accident_date} />
            </FormField>
            <FormField label="運転者">
              <Input value={form.driver_name} onChange={e => setForm(p => ({ ...p, driver_name: e.target.value }))} />
            </FormField>
            <div className="col-span-2">
              <FormField label="事故内容" required error={errors.accident_detail}>
                <Input value={form.accident_detail} onChange={e => setForm(p => ({ ...p, accident_detail: e.target.value }))} placeholder="例：駐車場内での接触事故" error={!!errors.accident_detail} />
              </FormField>
            </div>
            <FormField label="発生場所">
              <Input value={form.location} onChange={e => setForm(p => ({ ...p, location: e.target.value }))} />
            </FormField>
            <FormField label="相手方の有無">
              <Select value={form.has_counterparty} onChange={e => setForm(p => ({ ...p, has_counterparty: e.target.value }))}>
                <option value="false">なし</option>
                <option value="true">あり</option>
              </Select>
            </FormField>
            <FormField label="修理の有無">
              <Select value={form.has_repair} onChange={e => setForm(p => ({ ...p, has_repair: e.target.value }))}>
                <option value="false">なし</option>
                <option value="true">あり</option>
              </Select>
            </FormField>
            {form.has_repair === 'true' && (
              <>
                <FormField label="修理金額（円）">
                  <Input type="number" value={form.repair_cost} onChange={e => setForm(p => ({ ...p, repair_cost: e.target.value }))} min={0} />
                </FormField>
                <FormField label="保険使用">
                  <Select value={form.used_insurance} onChange={e => setForm(p => ({ ...p, used_insurance: e.target.value }))}>
                    <option value="false">なし</option>
                    <option value="true">あり</option>
                  </Select>
                </FormField>
              </>
            )}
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
          <div className="flex items-center justify-center h-24 text-gray-400 text-sm">事故履歴がありません</div>
        ) : (
          <div className="divide-y divide-gray-100">
            {sorted.map(a => (
              <div key={a.id} className="px-3 py-3 hover:bg-gray-50">
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <div className="flex items-center gap-2 flex-wrap mb-1">
                      <span className="text-xs font-semibold text-gray-900">{formatDate(a.accident_date)}</span>
                      {a.has_counterparty && <span className="text-xs bg-red-100 text-red-700 px-1.5 py-0.5 rounded">相手方あり</span>}
                      {a.used_insurance && <span className="text-xs bg-orange-100 text-orange-700 px-1.5 py-0.5 rounded">保険使用</span>}
                    </div>
                    <p className="text-xs text-gray-800">{a.accident_detail}</p>
                    <div className="text-xs text-gray-500 mt-1 space-x-3">
                      {a.location && <span>📍{a.location}</span>}
                      {a.driver_name && <span>👤{a.driver_name}</span>}
                      {a.has_repair && a.repair_cost != null && <span>修理: {formatYen(a.repair_cost)}</span>}
                    </div>
                  </div>
                  <button onClick={() => deleteRecord(a.id)} className="p-1 text-gray-400 hover:text-red-600 rounded flex-shrink-0">
                    <Trash2 size={12} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
