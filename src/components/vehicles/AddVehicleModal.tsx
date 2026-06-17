import { useState } from 'react';
import { Modal } from '../common/Modal';
import { FormField, Input, Select, Button } from '../common/FormField';
import type { Vehicle } from '../../types';
import { FACILITIES, VEHICLE_STATUSES, OWNERSHIP_TYPES, USAGE_PURPOSES } from '../../types';
import { vehicleRepository } from '../../repositories/vehicleRepository';

interface AddVehicleModalProps {
  isOpen: boolean;
  onClose: () => void;
  onAdd: (vehicle: Vehicle) => void;
}

export const AddVehicleModal = ({ isOpen, onClose, onAdd }: AddVehicleModalProps) => {
  const [form, setForm] = useState({
    vehicle_name: '',
    car_model: '',
    license_plate: '',
    facility: FACILITIES[0] as string,
    usage_purpose: '',
    capacity: '',
    parking_location: '',
    manager_name: '',
    model_year: '',
    purchase_date: '',
    purchase_price: '',
    ownership_type: '',
    current_mileage: '',
    last_inspection_date: '',
    next_inspection_date: '',
    insurance_company: '',
    insurance_expiry_date: '',
    status: '使用中' as string,
    notes: '',
  });
  const [saving, setSaving] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});

  const validate = () => {
    const e: Record<string, string> = {};
    if (!form.vehicle_name.trim()) e.vehicle_name = '車両名は必須です';
    if (!form.facility) e.facility = '所属施設は必須です';
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const save = async () => {
    if (!validate()) return;
    setSaving(true);
    try {
      const n = (v: string) => v ? Number(v) : null;
      const s = (v: string) => v || null;
      const vehicle = await vehicleRepository.create({
        vehicle_name: form.vehicle_name,
        car_model: form.car_model,
        license_plate: form.license_plate,
        facility: form.facility,
        usage_purpose: (form.usage_purpose as Vehicle['usage_purpose']) || null,
        capacity: n(form.capacity),
        parking_location: s(form.parking_location),
        manager_name: s(form.manager_name),
        model_year: n(form.model_year),
        purchase_date: s(form.purchase_date),
        purchase_price: n(form.purchase_price),
        ownership_type: (form.ownership_type as Vehicle['ownership_type']) || null,
        current_mileage: n(form.current_mileage),
        last_inspection_date: s(form.last_inspection_date),
        next_inspection_date: s(form.next_inspection_date),
        insurance_company: s(form.insurance_company),
        insurance_expiry_date: s(form.insurance_expiry_date),
        status: form.status as Vehicle['status'],
        disposal_date: null,
        notes: s(form.notes),
      });
      onAdd(vehicle);
      onClose();
    } catch (e) {
      alert(`保存に失敗しました: ${e}`);
    } finally {
      setSaving(false);
    }
  };

  const set = (key: string, value: string) => setForm(prev => ({ ...prev, [key]: value }));

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="車両を追加" size="lg">
      <div className="space-y-4">
        <div className="grid grid-cols-2 gap-3">
          <FormField label="車両名" required error={errors.vehicle_name}>
            <Input value={form.vehicle_name} onChange={e => set('vehicle_name', e.target.value)} placeholder="例：ハイエース1号車" error={!!errors.vehicle_name} />
          </FormField>
          <FormField label="車種">
            <Input value={form.car_model} onChange={e => set('car_model', e.target.value)} placeholder="例：トヨタ ハイエース" />
          </FormField>
          <FormField label="ナンバー">
            <Input value={form.license_plate} onChange={e => set('license_plate', e.target.value)} placeholder="例：大阪 800 あ 1234" />
          </FormField>
          <FormField label="所属施設" required error={errors.facility}>
            <Select value={form.facility} onChange={e => set('facility', e.target.value)} error={!!errors.facility}>
              {FACILITIES.map(f => <option key={f} value={f}>{f}</option>)}
            </Select>
          </FormField>
          <FormField label="使用目的">
            <Select value={form.usage_purpose} onChange={e => set('usage_purpose', e.target.value)}>
              <option value="">未設定</option>
              {USAGE_PURPOSES.map(u => <option key={u} value={u}>{u}</option>)}
            </Select>
          </FormField>
          <FormField label="定員数">
            <Input type="number" value={form.capacity} onChange={e => set('capacity', e.target.value)} placeholder="例：10" min={1} />
          </FormField>
          <FormField label="駐車場所">
            <Input value={form.parking_location} onChange={e => set('parking_location', e.target.value)} />
          </FormField>
          <FormField label="管理責任者">
            <Input value={form.manager_name} onChange={e => set('manager_name', e.target.value)} />
          </FormField>
          <FormField label="年式">
            <Input type="number" value={form.model_year} onChange={e => set('model_year', e.target.value)} placeholder="例：2021" />
          </FormField>
          <FormField label="購入区分">
            <Select value={form.ownership_type} onChange={e => set('ownership_type', e.target.value)}>
              <option value="">未設定</option>
              {OWNERSHIP_TYPES.map(o => <option key={o} value={o}>{o}</option>)}
            </Select>
          </FormField>
          <FormField label="現在走行距離（km）">
            <Input type="number" value={form.current_mileage} onChange={e => set('current_mileage', e.target.value)} placeholder="例：52850" min={0} />
          </FormField>
          <FormField label="次回車検日">
            <Input type="date" value={form.next_inspection_date} onChange={e => set('next_inspection_date', e.target.value)} />
          </FormField>
          <FormField label="保険満了日">
            <Input type="date" value={form.insurance_expiry_date} onChange={e => set('insurance_expiry_date', e.target.value)} />
          </FormField>
          <FormField label="ステータス">
            <Select value={form.status} onChange={e => set('status', e.target.value)}>
              {VEHICLE_STATUSES.map(s => <option key={s} value={s}>{s}</option>)}
            </Select>
          </FormField>
        </div>
        <div className="flex justify-end gap-2 pt-2 border-t">
          <Button variant="secondary" onClick={onClose}>キャンセル</Button>
          <Button onClick={save} loading={saving}>追加する</Button>
        </div>
      </div>
    </Modal>
  );
};
