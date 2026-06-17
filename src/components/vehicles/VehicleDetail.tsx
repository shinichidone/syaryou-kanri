import { useState } from 'react';
import { Edit2, Save, X, Trash2, Car } from 'lucide-react';
import type { Vehicle } from '../../types';
import { FACILITIES, VEHICLE_STATUSES, OWNERSHIP_TYPES, USAGE_PURPOSES } from '../../types';
import { VehicleStatusBadge } from '../common/Badge';
import { FormField, Input, Select, Textarea, Button } from '../common/FormField';
import { formatDate, formatYen, formatKm, isExpired, isSoon } from '../../utils/dateUtils';
import { vehicleRepository } from '../../repositories/vehicleRepository';

interface VehicleDetailProps {
  vehicle: Vehicle | null;
  onUpdate: (vehicle: Vehicle) => void;
  onDelete: (id: string) => void;
}


export const VehicleDetail = ({ vehicle, onUpdate, onDelete }: VehicleDetailProps) => {
  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState<Partial<Vehicle>>({});
  const [saving, setSaving] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});

  if (!vehicle) {
    return (
      <div className="flex flex-col items-center justify-center h-full text-gray-400 bg-white rounded-lg">
        <Car size={40} className="mb-2 text-gray-300" />
        <p className="text-sm">左の一覧から車両を選択してください</p>
      </div>
    );
  }

  const v = editing ? { ...vehicle, ...form } : vehicle;

  const startEdit = () => {
    setForm({ ...vehicle });
    setEditing(true);
    setErrors({});
  };

  const cancelEdit = () => {
    setEditing(false);
    setForm({});
    setErrors({});
  };

  const validate = (): boolean => {
    const e: Record<string, string> = {};
    if (!form.vehicle_name?.trim()) e.vehicle_name = '車両名は必須です';
    if (!form.facility) e.facility = '所属施設は必須です';
    if (form.next_inspection_date && isExpired(form.next_inspection_date)) {
      e.next_inspection_date = '次回車検日が過去日です。確認してください';
    }
    if (form.insurance_expiry_date && isExpired(form.insurance_expiry_date)) {
      e.insurance_expiry_date = '保険満了日が過去日です。確認してください';
    }
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const save = async () => {
    if (!validate()) return;
    setSaving(true);
    try {
      const updated = await vehicleRepository.update(vehicle.id, form);
      onUpdate(updated);
      setEditing(false);
      setForm({});
    } catch (e) {
      alert(`保存に失敗しました: ${e}`);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!confirm(`${vehicle.vehicle_name}を削除しますか？この操作は取り消せません。`)) return;
    try {
      await vehicleRepository.delete(vehicle.id);
      onDelete(vehicle.id);
    } catch (e) {
      alert(`削除に失敗しました: ${e}`);
    }
  };

  const set = (key: keyof Vehicle, val: unknown) => setForm(prev => ({ ...prev, [key]: val || null }));

  const inspExpired = v.next_inspection_date && isExpired(v.next_inspection_date);
  const inspSoon = v.next_inspection_date && isSoon(v.next_inspection_date, 30);
  const insExpired = v.insurance_expiry_date && isExpired(v.insurance_expiry_date);
  const insSoon = v.insurance_expiry_date && isSoon(v.insurance_expiry_date, 30);

  return (
    <div className="flex flex-col h-full bg-white">
      {/* ヘッダー */}
      <div className="flex items-center justify-between px-4 py-3 border-b border-gray-100">
        <div className="flex items-center gap-2 min-w-0">
          <Car size={16} className="text-blue-600 flex-shrink-0" />
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <h2 className="text-sm font-semibold text-gray-900 truncate">{vehicle.vehicle_name}</h2>
              <VehicleStatusBadge status={vehicle.status} />
            </div>
            <p className="text-xs text-gray-500">{vehicle.facility} / {vehicle.license_plate}</p>
          </div>
        </div>
        <div className="flex items-center gap-1.5 flex-shrink-0">
          {editing ? (
            <>
              <Button size="sm" onClick={save} loading={saving}>
                <Save size={13} /> 保存
              </Button>
              <Button size="sm" variant="secondary" onClick={cancelEdit}>
                <X size={13} /> キャンセル
              </Button>
            </>
          ) : (
            <>
              <Button size="sm" variant="secondary" onClick={startEdit}>
                <Edit2 size={13} /> 編集
              </Button>
              <Button size="sm" variant="danger" onClick={handleDelete}>
                <Trash2 size={13} />
              </Button>
            </>
          )}
        </div>
      </div>

      {/* 内容 */}
      <div className="flex-1 overflow-y-auto scrollbar-thin p-4">
        {/* アラートバー */}
        {(inspExpired || insExpired) && (
          <div className="mb-3 p-2.5 bg-red-50 border border-red-200 rounded-lg text-xs text-red-700 space-y-1">
            {inspExpired && <div>⚠️ 車検期限が切れています（{formatDate(v.next_inspection_date)}）</div>}
            {insExpired && <div>⚠️ 保険満了日が過ぎています（{formatDate(v.insurance_expiry_date)}）</div>}
          </div>
        )}
        {(inspSoon || insSoon) && !inspExpired && !insExpired && (
          <div className="mb-3 p-2.5 bg-amber-50 border border-amber-200 rounded-lg text-xs text-amber-700 space-y-1">
            {inspSoon && <div>🔔 車検が30日以内です（{formatDate(v.next_inspection_date)}）</div>}
            {insSoon && <div>🔔 保険更新が30日以内です（{formatDate(v.insurance_expiry_date)}）</div>}
          </div>
        )}

        {editing ? (
          <VehicleEditForm vehicle={v as Vehicle} form={form} onSet={set} errors={errors} />
        ) : (
          <VehicleViewDetail vehicle={v as Vehicle} />
        )}
      </div>
    </div>
  );
};

const VehicleViewDetail = ({ vehicle: v }: { vehicle: Vehicle }) => (
  <div className="space-y-4">
    <Section title="基本情報">
      <Grid>
        <InfoItem label="車両名" value={v.vehicle_name} />
        <InfoItem label="車種" value={v.car_model} />
        <InfoItem label="ナンバー" value={v.license_plate} />
        <InfoItem label="所属施設" value={v.facility} />
        <InfoItem label="使用目的" value={v.usage_purpose} />
        <InfoItem label="定員数" value={v.capacity != null ? `${v.capacity}名` : null} />
        <InfoItem label="駐車場所" value={v.parking_location} />
        <InfoItem label="管理責任者" value={v.manager_name} />
      </Grid>
    </Section>
    <Section title="購入情報">
      <Grid>
        <InfoItem label="年式" value={v.model_year != null ? `${v.model_year}年式` : null} />
        <InfoItem label="購入日" value={formatDate(v.purchase_date)} />
        <InfoItem label="購入金額" value={formatYen(v.purchase_price)} />
        <InfoItem label="購入区分" value={v.ownership_type} />
      </Grid>
    </Section>
    <Section title="走行・点検情報">
      <Grid>
        <InfoItem label="現在走行距離" value={formatKm(v.current_mileage)} highlight />
        <InfoItem label="車検実施日" value={formatDate(v.last_inspection_date)} />
        <InfoItem label="次回車検日" value={formatDate(v.next_inspection_date)} warn={!!(v.next_inspection_date && isExpired(v.next_inspection_date))} />
        <InfoItem label="保険会社" value={v.insurance_company} />
        <InfoItem label="保険満了日" value={formatDate(v.insurance_expiry_date)} warn={!!(v.insurance_expiry_date && isExpired(v.insurance_expiry_date))} />
      </Grid>
    </Section>
    <Section title="ステータス">
      <Grid>
        <InfoItem label="ステータス" value={<VehicleStatusBadge status={v.status} />} />
        <InfoItem label="廃車・売却日" value={formatDate(v.disposal_date)} />
      </Grid>
    </Section>
    {v.notes && (
      <Section title="備考">
        <p className="text-sm text-gray-700 whitespace-pre-wrap">{v.notes}</p>
      </Section>
    )}
  </div>
);

const VehicleEditForm = ({ form, onSet, errors }: { vehicle: Vehicle; form: Partial<Vehicle>; onSet: (k: keyof Vehicle, v: unknown) => void; errors: Record<string, string> }) => (
  <div className="space-y-4">
    <Section title="基本情報">
      <div className="grid grid-cols-2 gap-3">
        <FormField label="車両名" required error={errors.vehicle_name}>
          <Input value={form.vehicle_name ?? ''} onChange={e => onSet('vehicle_name', e.target.value)} placeholder="例：ハイエース1号車" error={!!errors.vehicle_name} />
        </FormField>
        <FormField label="車種">
          <Input value={form.car_model ?? ''} onChange={e => onSet('car_model', e.target.value)} placeholder="例：トヨタ ハイエース" />
        </FormField>
        <FormField label="ナンバー">
          <Input value={form.license_plate ?? ''} onChange={e => onSet('license_plate', e.target.value)} placeholder="例：大阪 800 あ 1234" />
        </FormField>
        <FormField label="所属施設" required error={errors.facility}>
          <Select value={form.facility ?? ''} onChange={e => onSet('facility', e.target.value)} error={!!errors.facility}>
            {FACILITIES.map(f => <option key={f} value={f}>{f}</option>)}
          </Select>
        </FormField>
        <FormField label="使用目的">
          <Select value={form.usage_purpose ?? ''} onChange={e => onSet('usage_purpose', e.target.value)}>
            <option value="">未設定</option>
            {USAGE_PURPOSES.map(u => <option key={u} value={u}>{u}</option>)}
          </Select>
        </FormField>
        <FormField label="定員数">
          <Input type="number" value={form.capacity ?? ''} onChange={e => onSet('capacity', e.target.value ? Number(e.target.value) : null)} placeholder="例：10" min={1} />
        </FormField>
        <FormField label="駐車場所">
          <Input value={form.parking_location ?? ''} onChange={e => onSet('parking_location', e.target.value)} />
        </FormField>
        <FormField label="管理責任者">
          <Input value={form.manager_name ?? ''} onChange={e => onSet('manager_name', e.target.value)} />
        </FormField>
      </div>
    </Section>
    <Section title="購入情報">
      <div className="grid grid-cols-2 gap-3">
        <FormField label="年式">
          <Input type="number" value={form.model_year ?? ''} onChange={e => onSet('model_year', e.target.value ? Number(e.target.value) : null)} placeholder="例：2021" min={1990} max={2030} />
        </FormField>
        <FormField label="購入日">
          <Input type="date" value={form.purchase_date ?? ''} onChange={e => onSet('purchase_date', e.target.value)} />
        </FormField>
        <FormField label="購入金額">
          <Input type="number" value={form.purchase_price ?? ''} onChange={e => onSet('purchase_price', e.target.value ? Number(e.target.value) : null)} placeholder="例：2800000" min={0} />
        </FormField>
        <FormField label="購入区分">
          <Select value={form.ownership_type ?? ''} onChange={e => onSet('ownership_type', e.target.value)}>
            <option value="">未設定</option>
            {OWNERSHIP_TYPES.map(o => <option key={o} value={o}>{o}</option>)}
          </Select>
        </FormField>
      </div>
    </Section>
    <Section title="走行・点検情報">
      <div className="grid grid-cols-2 gap-3">
        <FormField label="現在走行距離（km）">
          <Input type="number" value={form.current_mileage ?? ''} onChange={e => onSet('current_mileage', e.target.value ? Number(e.target.value) : null)} placeholder="例：52850" min={0} />
        </FormField>
        <FormField label="車検実施日">
          <Input type="date" value={form.last_inspection_date ?? ''} onChange={e => onSet('last_inspection_date', e.target.value)} />
        </FormField>
        <FormField label="次回車検日" error={errors.next_inspection_date}>
          <Input type="date" value={form.next_inspection_date ?? ''} onChange={e => onSet('next_inspection_date', e.target.value)} error={!!errors.next_inspection_date} />
        </FormField>
        <FormField label="保険会社">
          <Input value={form.insurance_company ?? ''} onChange={e => onSet('insurance_company', e.target.value)} />
        </FormField>
        <FormField label="保険満了日" error={errors.insurance_expiry_date}>
          <Input type="date" value={form.insurance_expiry_date ?? ''} onChange={e => onSet('insurance_expiry_date', e.target.value)} error={!!errors.insurance_expiry_date} />
        </FormField>
      </div>
    </Section>
    <Section title="ステータス">
      <div className="grid grid-cols-2 gap-3">
        <FormField label="ステータス">
          <Select value={form.status ?? '使用中'} onChange={e => onSet('status', e.target.value)}>
            {VEHICLE_STATUSES.map(s => <option key={s} value={s}>{s}</option>)}
          </Select>
        </FormField>
        <FormField label="廃車・売却日">
          <Input type="date" value={form.disposal_date ?? ''} onChange={e => onSet('disposal_date', e.target.value)} />
        </FormField>
      </div>
    </Section>
    <Section title="備考">
      <Textarea value={form.notes ?? ''} onChange={e => onSet('notes', e.target.value)} rows={3} placeholder="備考を入力" />
    </Section>
  </div>
);

const Section = ({ title, children }: { title: string; children: React.ReactNode }) => (
  <div>
    <h3 className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-2 pb-1 border-b border-gray-100">{title}</h3>
    {children}
  </div>
);

const Grid = ({ children }: { children: React.ReactNode }) => (
  <div className="grid grid-cols-2 gap-x-4 gap-y-2">{children}</div>
);

const InfoItem = ({ label, value, highlight, warn }: { label: string; value: React.ReactNode; highlight?: boolean; warn?: boolean }) => (
  <div>
    <dt className="text-xs text-gray-500">{label}</dt>
    <dd className={`text-sm mt-0.5 ${highlight ? 'font-semibold text-blue-700' : warn ? 'text-red-600 font-medium' : 'text-gray-900'}`}>
      {value ?? <span className="text-gray-400 text-xs">未設定</span>}
    </dd>
  </div>
);
