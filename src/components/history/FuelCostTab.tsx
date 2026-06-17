import { useState } from 'react';
import { Plus, Trash2, AlertTriangle } from 'lucide-react';
import type { Vehicle, FacilityFuelCost, MonthlyMileageHistory } from '../../types';
import { FACILITIES } from '../../types';
import { FormField, Input, Select, Button, Textarea } from '../common/FormField';
import { formatMonth, formatYen, formatMonthKey } from '../../utils/dateUtils';
import { fuelCostRepository } from '../../repositories/historyRepository';

interface Props {
  vehicle: Vehicle | null;
  fuelCosts: FacilityFuelCost[];
  vehicles: Vehicle[];
  mileageHistories: MonthlyMileageHistory[];
  onUpdate: (costs: FacilityFuelCost[]) => void;
}

export const FuelCostTab = ({ vehicle, fuelCosts, vehicles, mileageHistories, onUpdate }: Props) => {
  const [showForm, setShowForm] = useState(false);
  const defaultFacility = vehicle?.facility ?? FACILITIES[0];
  const [form, setForm] = useState({ target_month: '', facility: defaultFacility, fuel_cost: '', input_user: '', notes: '' });
  const [saving, setSaving] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});

  // 施設別にフィルター（対象施設の月次ガソリン代を表示）
  const facilityFilter = vehicle?.facility ?? '';
  const filtered = fuelCosts
    .filter(f => !facilityFilter || f.facility === facilityFilter)
    .sort((a, b) => b.target_month.localeCompare(a.target_month));

  // 施設の月間走行距離を計算
  const calcFacilityMileage = (facility: string, monthKey: string): number => {
    const facilityVehicles = vehicles.filter(v => v.facility === facility);
    return facilityVehicles.reduce((sum, v) => {
      const record = mileageHistories.find(m => m.vehicle_id === v.id && formatMonthKey(m.target_month) === monthKey);
      return sum + (record?.monthly_mileage ?? 0);
    }, 0);
  };

  const validate = () => {
    const e: Record<string, string> = {};
    if (!form.target_month) e.target_month = '対象月は必須です';
    if (!form.facility) e.facility = '施設は必須です';
    if (!form.fuel_cost || Number(form.fuel_cost) <= 0) e.fuel_cost = 'ガソリン代を入力してください';
    const monthKey = form.target_month;
    const dup = fuelCosts.find(f => f.facility === form.facility && formatMonthKey(f.target_month) === monthKey);
    if (dup) e.target_month = 'この施設・この月のガソリン代はすでに登録されています';
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const save = async () => {
    if (!validate()) return;
    setSaving(true);
    try {
      const monthDate = form.target_month + '-01';
      const monthKey = form.target_month;
      const facilityMileage = calcFacilityMileage(form.facility, monthKey);
      const fuelCostNum = Number(form.fuel_cost);
      const fuelCostPerKm = facilityMileage > 0 ? Math.round((fuelCostNum / facilityMileage) * 10) / 10 : null;

      if (facilityMileage === 0) {
        const proceed = confirm(`${form.facility}の${form.target_month}の走行距離が0kmです。\n1kmあたり燃料コストを計算できません。\nこのまま保存しますか？`);
        if (!proceed) { setSaving(false); return; }
      }

      const newRecord = await fuelCostRepository.create({
        target_month: monthDate,
        facility: form.facility,
        fuel_cost: fuelCostNum,
        facility_monthly_mileage: facilityMileage || null,
        fuel_cost_per_km: fuelCostPerKm,
        receipt_image_url: null,
        input_date: new Date().toISOString().split('T')[0],
        input_user: form.input_user || null,
        notes: form.notes || null,
      });

      // 前月比チェック
      const prevMonthKey = (() => {
        const d = new Date(form.target_month + '-01');
        d.setMonth(d.getMonth() - 1);
        return formatMonthKey(d.toISOString().split('T')[0]);
      })();
      const prevRecord = fuelCosts.find(f => f.facility === form.facility && formatMonthKey(f.target_month) === prevMonthKey);
      if (prevRecord && Math.abs(fuelCostNum - prevRecord.fuel_cost) / prevRecord.fuel_cost > 0.2) {
        alert(`前月（${formatYen(prevRecord.fuel_cost)}）と比べて20%以上の増減があります。確認してください。`);
      }

      onUpdate([...fuelCosts, newRecord]);
      setForm({ target_month: '', facility: defaultFacility, fuel_cost: '', input_user: '', notes: '' });
      setShowForm(false);
    } catch (e) {
      alert(`保存に失敗しました: ${e}`);
    } finally {
      setSaving(false);
    }
  };

  const deleteRecord = async (id: string) => {
    if (!confirm('このガソリン代記録を削除しますか？')) return;
    await fuelCostRepository.delete(id);
    onUpdate(fuelCosts.filter(f => f.id !== id));
  };

  // プレビュー計算
  const previewMileage = form.target_month && form.facility ? calcFacilityMileage(form.facility, form.target_month) : null;
  const previewCostPerKm = previewMileage && form.fuel_cost ? Math.round(Number(form.fuel_cost) / previewMileage * 10) / 10 : null;

  return (
    <div className="flex flex-col h-full">
      <div className="flex items-center justify-between px-3 py-2 border-b border-gray-100">
        <span className="text-xs text-gray-500">{facilityFilter ? `${facilityFilter}のガソリン代` : '全施設のガソリン代'} {filtered.length}件</span>
        <Button size="sm" onClick={() => setShowForm(!showForm)}>
          <Plus size={13} /> ガソリン代を追加
        </Button>
      </div>

      {showForm && (
        <div className="px-3 py-3 border-b border-blue-100 bg-blue-50">
          <h4 className="text-xs font-semibold text-blue-800 mb-2">施設別ガソリン代を追加</h4>
          <div className="grid grid-cols-2 gap-2">
            <FormField label="対象月" required error={errors.target_month}>
              <Input type="month" value={form.target_month} onChange={e => setForm(p => ({ ...p, target_month: e.target.value }))} error={!!errors.target_month} />
            </FormField>
            <FormField label="施設" required error={errors.facility}>
              <Select value={form.facility} onChange={e => setForm(p => ({ ...p, facility: e.target.value }))} error={!!errors.facility}>
                {FACILITIES.map(f => <option key={f} value={f}>{f}</option>)}
              </Select>
            </FormField>
            <FormField label="ガソリン代合計（円）" required error={errors.fuel_cost}>
              <Input type="number" value={form.fuel_cost} onChange={e => setForm(p => ({ ...p, fuel_cost: e.target.value }))} placeholder="例：85000" min={0} error={!!errors.fuel_cost} />
            </FormField>
            <FormField label="入力者">
              <Input value={form.input_user} onChange={e => setForm(p => ({ ...p, input_user: e.target.value }))} />
            </FormField>
            <div className="col-span-2">
              <FormField label="備考">
                <Textarea value={form.notes} onChange={e => setForm(p => ({ ...p, notes: e.target.value }))} rows={2} />
              </FormField>
            </div>
          </div>

          {/* プレビュー */}
          {form.target_month && form.facility && (
            <div className="mt-2 p-2 bg-white rounded border border-blue-200 text-xs">
              <div className="grid grid-cols-3 gap-2">
                <div><span className="text-gray-500">施設月間走行距離:</span> <span className="font-medium">{previewMileage != null ? `${previewMileage.toLocaleString()} km` : '未入力'}</span></div>
                <div><span className="text-gray-500">ガソリン代:</span> <span className="font-medium">{form.fuel_cost ? formatYen(Number(form.fuel_cost)) : '-'}</span></div>
                <div><span className="text-gray-500">1kmあたりコスト:</span> <span className="font-semibold text-blue-700">{previewCostPerKm != null ? `${previewCostPerKm}円/km` : '-'}</span></div>
              </div>
              {previewMileage === 0 && (
                <div className="flex items-center gap-1 mt-1 text-amber-600"><AlertTriangle size={12} />この月の走行距離が未入力のため、1kmあたりコストを計算できません</div>
              )}
            </div>
          )}

          <p className="mt-1.5 text-xs text-amber-600 flex items-center gap-1"><AlertTriangle size={11} />領収書画像はSupabase設定後に添付できます</p>
          <div className="flex gap-2 mt-2">
            <Button size="sm" onClick={save} loading={saving}>保存</Button>
            <Button size="sm" variant="secondary" onClick={() => { setShowForm(false); setErrors({}); }}>キャンセル</Button>
          </div>
        </div>
      )}

      <div className="flex-1 overflow-y-auto scrollbar-thin">
        {filtered.length === 0 ? (
          <div className="flex items-center justify-center h-24 text-gray-400 text-sm">ガソリン代の記録がありません</div>
        ) : (
          <table className="w-full text-xs">
            <thead className="bg-gray-50 sticky top-0">
              <tr>
                <th className="text-left px-3 py-2 text-gray-500 font-medium">対象月</th>
                <th className="text-left px-3 py-2 text-gray-500 font-medium">施設</th>
                <th className="text-right px-3 py-2 text-gray-500 font-medium">ガソリン代</th>
                <th className="text-right px-3 py-2 text-gray-500 font-medium">月間走行距離</th>
                <th className="text-right px-3 py-2 text-gray-500 font-medium">1kmコスト</th>
                <th className="text-left px-3 py-2 text-gray-500 font-medium">入力者</th>
                <th className="text-center px-3 py-2 text-gray-500 font-medium">領収書</th>
                <th className="px-2 py-2"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {filtered.map(f => (
                <tr key={f.id} className="hover:bg-gray-50">
                  <td className="px-3 py-2 font-medium">{formatMonth(f.target_month)}</td>
                  <td className="px-3 py-2 text-gray-700 max-w-28"><div className="truncate">{f.facility}</div></td>
                  <td className="px-3 py-2 text-right font-medium">{formatYen(f.fuel_cost)}</td>
                  <td className="px-3 py-2 text-right text-gray-600">{f.facility_monthly_mileage != null ? `${f.facility_monthly_mileage.toLocaleString()} km` : '-'}</td>
                  <td className="px-3 py-2 text-right font-semibold text-blue-700">{f.fuel_cost_per_km != null ? `${f.fuel_cost_per_km.toFixed(1)}円/km` : '-'}</td>
                  <td className="px-3 py-2 text-gray-600">{f.input_user ?? '-'}</td>
                  <td className="px-3 py-2 text-center">
                    {f.receipt_image_url
                      ? <span className="text-blue-500">📎</span>
                      : <span className="text-amber-400"><AlertTriangle size={13} className="inline" /></span>
                    }
                  </td>
                  <td className="px-2 py-2">
                    <button onClick={() => deleteRecord(f.id)} className="p-1 text-gray-400 hover:text-red-600 rounded">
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
