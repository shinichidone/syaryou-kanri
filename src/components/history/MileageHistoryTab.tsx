import { useState } from 'react';
import { Plus, Trash2, AlertTriangle, Image } from 'lucide-react';
import type { Vehicle, MonthlyMileageHistory } from '../../types';
import { FormField, Input, Button } from '../common/FormField';
import { formatMonth, formatKm, formatMonthKey } from '../../utils/dateUtils';
import { mileageRepository } from '../../repositories/historyRepository';
import { vehicleRepository } from '../../repositories/vehicleRepository';

interface Props {
  vehicle: Vehicle | null;
  histories: MonthlyMileageHistory[];
  allHistories: MonthlyMileageHistory[];
  onUpdate: (histories: MonthlyMileageHistory[], updatedVehicle?: Vehicle) => void;
}

export const MileageHistoryTab = ({ vehicle, histories, allHistories, onUpdate }: Props) => {
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ target_month: '', odometer_reading: '', input_user: '', notes: '' });
  const [saving, setSaving] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});

  const sorted = [...histories].sort((a, b) => b.target_month.localeCompare(a.target_month));

  const getPrevReading = (month: string): number | null => {
    if (!vehicle) return null;
    const prevMonth = new Date(month);
    prevMonth.setMonth(prevMonth.getMonth() - 1);
    const prevMonthStr = formatMonthKey(prevMonth.toISOString().split('T')[0]);
    const prev = allHistories.find(m => m.vehicle_id === vehicle.id && formatMonthKey(m.target_month) === prevMonthStr);
    return prev?.odometer_reading ?? vehicle.current_mileage ?? null;
  };

  const validate = () => {
    const e: Record<string, string> = {};
    if (!form.target_month) e.target_month = '対象月は必須です';
    if (!form.odometer_reading || Number(form.odometer_reading) <= 0) e.odometer_reading = '月末走行距離を入力してください';
    const prev = form.target_month ? getPrevReading(form.target_month + '-01') : null;
    if (prev !== null && Number(form.odometer_reading) < prev) {
      e.odometer_reading = `前月（${prev.toLocaleString()}km）より少ない値です。入力ミスの可能性があります。`;
    }
    const dup = histories.find(h => formatMonthKey(h.target_month) === form.target_month);
    if (dup) e.target_month = 'この月の記録はすでに登録されています';
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const save = async () => {
    if (!vehicle) return;
    if (!validate()) return;
    setSaving(true);
    try {
      const monthDate = form.target_month + '-01';
      const prev = getPrevReading(monthDate);
      const odometer = Number(form.odometer_reading);
      const monthly = prev !== null ? odometer - prev : null;

      const newRecord = await mileageRepository.create({
        vehicle_id: vehicle.id,
        target_month: monthDate,
        odometer_reading: odometer,
        previous_odometer_reading: prev,
        monthly_mileage: monthly,
        meter_image_url: null,
        input_date: new Date().toISOString().split('T')[0],
        input_user: form.input_user || null,
        notes: form.notes || null,
      });

      // 車両の現在走行距離を更新
      let updatedVehicle: Vehicle | undefined;
      const latestReading = Math.max(odometer, ...allHistories.filter(m => m.vehicle_id === vehicle.id).map(m => m.odometer_reading));
      if (odometer >= latestReading) {
        updatedVehicle = await vehicleRepository.update(vehicle.id, { current_mileage: odometer });
      }

      onUpdate([...allHistories, newRecord], updatedVehicle);
      setForm({ target_month: '', odometer_reading: '', input_user: '', notes: '' });
      setShowForm(false);
    } catch (e) {
      alert(`保存に失敗しました: ${e}`);
    } finally {
      setSaving(false);
    }
  };

  const deleteRecord = async (id: string) => {
    if (!confirm('この走行距離記録を削除しますか？')) return;
    await mileageRepository.delete(id);
    onUpdate(allHistories.filter(m => m.id !== id));
  };

  const prevReading = form.target_month ? getPrevReading(form.target_month + '-01') : null;
  const currentOdometer = form.odometer_reading ? Number(form.odometer_reading) : null;
  const calculatedMonthly = prevReading !== null && currentOdometer !== null ? currentOdometer - prevReading : null;

  if (!vehicle) {
    return <div className="flex items-center justify-center h-full text-gray-400 text-sm">車両を選択してください</div>;
  }

  return (
    <div className="flex flex-col h-full">
      {/* 追加ボタン */}
      <div className="flex items-center justify-between px-3 py-2 border-b border-gray-100">
        <span className="text-xs text-gray-500">{sorted.length}件の記録</span>
        <Button size="sm" onClick={() => setShowForm(!showForm)}>
          <Plus size={13} /> 月次走行距離を追加
        </Button>
      </div>

      {/* 追加フォーム */}
      {showForm && (
        <div className="px-3 py-3 border-b border-blue-100 bg-blue-50">
          <h4 className="text-xs font-semibold text-blue-800 mb-2">新しい月次走行距離を追加</h4>
          <div className="grid grid-cols-2 gap-2">
            <FormField label="対象月" required error={errors.target_month}>
              <Input type="month" value={form.target_month} onChange={e => setForm(p => ({ ...p, target_month: e.target.value }))} error={!!errors.target_month} />
            </FormField>
            <FormField label="月末時点の総走行距離（km）" required error={errors.odometer_reading}>
              <Input type="number" value={form.odometer_reading} onChange={e => setForm(p => ({ ...p, odometer_reading: e.target.value }))} placeholder="例：52850" min={0} error={!!errors.odometer_reading} />
            </FormField>
            <FormField label="入力者">
              <Input value={form.input_user} onChange={e => setForm(p => ({ ...p, input_user: e.target.value }))} />
            </FormField>
            <FormField label="備考">
              <Input value={form.notes} onChange={e => setForm(p => ({ ...p, notes: e.target.value }))} />
            </FormField>
          </div>

          {/* 自動計算プレビュー */}
          {form.target_month && (
            <div className="mt-2 p-2 bg-white rounded border border-blue-200 text-xs">
              <div className="grid grid-cols-3 gap-2">
                <div><span className="text-gray-500">前月末走行距離:</span> <span className="font-medium">{prevReading != null ? formatKm(prevReading) : '不明'}</span></div>
                <div><span className="text-gray-500">今月末走行距離:</span> <span className="font-medium">{currentOdometer != null ? formatKm(currentOdometer) : '-'}</span></div>
                <div><span className="text-gray-500">当月走行距離:</span> <span className={`font-semibold ${calculatedMonthly !== null && calculatedMonthly < 0 ? 'text-red-600' : 'text-blue-700'}`}>{calculatedMonthly !== null ? formatKm(calculatedMonthly) : '-'}</span></div>
              </div>
              {calculatedMonthly !== null && calculatedMonthly < 0 && (
                <div className="flex items-center gap-1 mt-1 text-red-600"><AlertTriangle size={12} />前月より走行距離が少ない入力です。確認してください。</div>
              )}
              {calculatedMonthly !== null && calculatedMonthly > 3000 && (
                <div className="flex items-center gap-1 mt-1 text-amber-600"><AlertTriangle size={12} />当月走行距離が3,000kmを超えています。確認してください。</div>
              )}
            </div>
          )}

          <div className="flex gap-2 mt-2">
            <Button size="sm" onClick={save} loading={saving}>保存</Button>
            <Button size="sm" variant="secondary" onClick={() => { setShowForm(false); setErrors({}); }}>キャンセル</Button>
          </div>
        </div>
      )}

      {/* 一覧 */}
      <div className="flex-1 overflow-y-auto scrollbar-thin">
        {sorted.length === 0 ? (
          <div className="flex items-center justify-center h-24 text-gray-400 text-sm">走行距離の記録がありません</div>
        ) : (
          <table className="w-full text-xs">
            <thead className="bg-gray-50 sticky top-0">
              <tr>
                <th className="text-left px-3 py-2 text-gray-500 font-medium">対象月</th>
                <th className="text-right px-3 py-2 text-gray-500 font-medium">月末総走行距離</th>
                <th className="text-right px-3 py-2 text-gray-500 font-medium">前月末</th>
                <th className="text-right px-3 py-2 text-gray-500 font-medium">当月走行距離</th>
                <th className="text-left px-3 py-2 text-gray-500 font-medium">入力者</th>
                <th className="text-left px-3 py-2 text-gray-500 font-medium">画像</th>
                <th className="px-2 py-2"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {sorted.map(h => (
                <tr key={h.id} className="hover:bg-gray-50">
                  <td className="px-3 py-2 font-medium">{formatMonth(h.target_month)}</td>
                  <td className="px-3 py-2 text-right">{h.odometer_reading.toLocaleString()} km</td>
                  <td className="px-3 py-2 text-right text-gray-500">{h.previous_odometer_reading != null ? `${h.previous_odometer_reading.toLocaleString()} km` : '-'}</td>
                  <td className={`px-3 py-2 text-right font-semibold ${h.monthly_mileage != null && h.monthly_mileage < 0 ? 'text-red-600' : 'text-blue-700'}`}>
                    {h.monthly_mileage != null ? `${h.monthly_mileage.toLocaleString()} km` : '-'}
                  </td>
                  <td className="px-3 py-2 text-gray-600">{h.input_user ?? '-'}</td>
                  <td className="px-3 py-2">
                    {h.meter_image_url
                      ? <a href={h.meter_image_url} target="_blank" rel="noopener noreferrer" className="text-blue-500 hover:text-blue-700"><Image size={14} /></a>
                      : <span className="text-gray-300"><Image size={14} /></span>
                    }
                  </td>
                  <td className="px-2 py-2">
                    <button onClick={() => deleteRecord(h.id)} className="p-1 text-gray-400 hover:text-red-600 rounded">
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
