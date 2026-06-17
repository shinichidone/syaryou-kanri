import { useState, useEffect, useCallback } from 'react';
import type { Vehicle, MonthlyMileageHistory, RepairHistory, TireHistory, InsuranceHistory, AccidentHistory, FacilityFuelCost, ActionTask, Alert, VehicleFilter } from '../types';
import { vehicleRepository } from '../repositories/vehicleRepository';
import { mileageRepository, repairRepository, insuranceRepository, fuelCostRepository, taskRepository } from '../repositories/historyRepository';
import { isExpired, isSoon, getCurrentMonth, formatMonthKey } from '../utils/dateUtils';

export const useAppData = () => {
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [mileageHistories, setMileageHistories] = useState<MonthlyMileageHistory[]>([]);
  const [repairHistories, setRepairHistories] = useState<RepairHistory[]>([]);
  const [tireHistories, setTireHistories] = useState<TireHistory[]>([]);
  const [insuranceHistories, setInsuranceHistories] = useState<InsuranceHistory[]>([]);
  const [accidentHistories, setAccidentHistories] = useState<AccidentHistory[]>([]);
  const [fuelCosts, setFuelCosts] = useState<FacilityFuelCost[]>([]);
  const [tasks, setTasks] = useState<ActionTask[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadAll = useCallback(async () => {
    try {
      setLoading(true);
      const [v, m, r, t, i, a, f, tk] = await Promise.all([
        vehicleRepository.getAll(),
        mileageRepository.getAll(),
        repairRepository.getAll(),
        Promise.resolve<import('../types').TireHistory[]>([]),
        insuranceRepository.getAll(),
        Promise.resolve<AccidentHistory[]>([]),
        fuelCostRepository.getAll(),
        taskRepository.getAll(),
      ]);
      setVehicles(v);
      setMileageHistories(m);
      setRepairHistories(r);
      setTireHistories(t);
      setInsuranceHistories(i);
      setAccidentHistories(a);
      setFuelCosts(f);
      setTasks(tk);
    } catch (e) {
      const msg = e instanceof Error ? e.message : (typeof e === 'object' && e !== null && 'message' in e) ? String((e as {message: unknown}).message) : String(e);
      setError(msg);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { loadAll(); }, [loadAll]);

  // アラート計算
  const alerts: Alert[] = generateAlerts(vehicles, mileageHistories, fuelCosts, tasks, repairHistories, insuranceHistories);

  return {
    vehicles, setVehicles,
    mileageHistories, setMileageHistories,
    repairHistories, setRepairHistories,
    tireHistories, setTireHistories,
    insuranceHistories, setInsuranceHistories,
    accidentHistories, setAccidentHistories,
    fuelCosts, setFuelCosts,
    tasks, setTasks,
    alerts,
    loading, error,
    reload: loadAll,
  };
};

function generateAlerts(
  vehicles: Vehicle[],
  mileage: MonthlyMileageHistory[],
  fuelCosts: FacilityFuelCost[],
  tasks: ActionTask[],
  repairs: RepairHistory[],
  insurance: InsuranceHistory[],
): Alert[] {
  const alerts: Alert[] = [];
  const now = new Date().toISOString();
  const currentMonth = getCurrentMonth();
  const currentMonthKey = formatMonthKey(currentMonth);

  vehicles.forEach(v => {
    // 車検切れ
    if (v.next_inspection_date && isExpired(v.next_inspection_date)) {
      alerts.push({ id: `insp_exp_${v.id}`, type: 'inspection_expired', severity: 'high', title: '車検期限切れ', description: `${v.vehicle_name}（${v.facility}）の車検が期限切れです。`, vehicle_id: v.id, vehicle_name: v.vehicle_name, facility: v.facility, related_date: v.next_inspection_date, created_at: now });
    }
    // 車検30日以内
    else if (v.next_inspection_date && isSoon(v.next_inspection_date, 30)) {
      alerts.push({ id: `insp_soon_${v.id}`, type: 'inspection_soon', severity: 'medium', title: '車検30日以内', description: `${v.vehicle_name}（${v.facility}）の車検が30日以内です。`, vehicle_id: v.id, vehicle_name: v.vehicle_name, facility: v.facility, related_date: v.next_inspection_date, created_at: now });
    }
    // 保険切れ
    if (v.insurance_expiry_date && isExpired(v.insurance_expiry_date)) {
      alerts.push({ id: `ins_exp_${v.id}`, type: 'insurance_expired', severity: 'high', title: '保険期限切れ', description: `${v.vehicle_name}（${v.facility}）の保険が期限切れです。`, vehicle_id: v.id, vehicle_name: v.vehicle_name, facility: v.facility, related_date: v.insurance_expiry_date, created_at: now });
    }
    // 保険30日以内
    else if (v.insurance_expiry_date && isSoon(v.insurance_expiry_date, 30)) {
      alerts.push({ id: `ins_soon_${v.id}`, type: 'insurance_soon', severity: 'medium', title: '保険更新30日以内', description: `${v.vehicle_name}（${v.facility}）の保険更新が30日以内です。`, vehicle_id: v.id, vehicle_name: v.vehicle_name, facility: v.facility, related_date: v.insurance_expiry_date, created_at: now });
    }
    // 走行距離未入力（使用中車両のみ）
    if (v.status === '使用中') {
      const thisMonthRecord = mileage.find(m => m.vehicle_id === v.id && formatMonthKey(m.target_month) === currentMonthKey);
      if (!thisMonthRecord) {
        alerts.push({ id: `mil_missing_${v.id}`, type: 'mileage_not_entered', severity: 'medium', title: '今月走行距離未入力', description: `${v.vehicle_name}（${v.facility}）の今月の走行距離が未入力です。`, vehicle_id: v.id, vehicle_name: v.vehicle_name, facility: v.facility, created_at: now });
      }
    }
    // 総走行距離10万km超え
    if (v.current_mileage && v.current_mileage >= 100000) {
      alerts.push({ id: `mil_100k_${v.id}`, type: 'mileage_over_100k', severity: 'medium', title: '走行距離10万km超え', description: `${v.vehicle_name}（${v.facility}）の総走行距離が${v.current_mileage.toLocaleString()}kmです。買い替えを検討してください。`, vehicle_id: v.id, vehicle_name: v.vehicle_name, facility: v.facility, created_at: now });
    }
    // 修理書類未添付
    const vehicleRepairs = repairs.filter(r => r.vehicle_id === v.id);
    const missingRepairDoc = vehicleRepairs.filter(r => !r.receipt_image_url && !r.invoice_image_url);
    if (missingRepairDoc.length > 0) {
      alerts.push({ id: `repair_doc_${v.id}`, type: 'repair_doc_missing', severity: 'low', title: '修理書類画像未添付', description: `${v.vehicle_name}に書類画像が未添付の修理履歴が${missingRepairDoc.length}件あります。`, vehicle_id: v.id, vehicle_name: v.vehicle_name, facility: v.facility, created_at: now });
    }
    // 保険証券画像未添付
    const latestInsurance = insurance.filter(i => i.vehicle_id === v.id);
    const missingInsDoc = latestInsurance.filter(i => !i.insurance_document_url);
    if (missingInsDoc.length > 0) {
      alerts.push({ id: `ins_doc_${v.id}`, type: 'insurance_doc_missing', severity: 'low', title: '保険証券画像未添付', description: `${v.vehicle_name}に保険証券画像が未添付の記録が${missingInsDoc.length}件あります。`, vehicle_id: v.id, vehicle_name: v.vehicle_name, facility: v.facility, created_at: now });
    }
  });

  // 走行距離が前月より少ない
  mileage.forEach(m => {
    if (m.previous_odometer_reading && m.odometer_reading < m.previous_odometer_reading) {
      const v = vehicles.find(v => v.id === m.vehicle_id);
      alerts.push({ id: `mil_dec_${m.id}`, type: 'mileage_decreased', severity: 'high', title: '走行距離が前月より減少', description: `${v?.vehicle_name ?? m.vehicle_id}の走行距離が前月より少なく入力されています。入力ミスの可能性があります。`, vehicle_id: m.vehicle_id, vehicle_name: v?.vehicle_name, facility: v?.facility, created_at: now });
    }
  });

  // ガソリン代未入力施設
  const facilitiesWithVehicles = [...new Set(vehicles.filter(v => v.status === '使用中').map(v => v.facility))];
  facilitiesWithVehicles.forEach(facility => {
    const thisMonthFuel = fuelCosts.find(f => f.facility === facility && formatMonthKey(f.target_month) === currentMonthKey);
    if (!thisMonthFuel) {
      alerts.push({ id: `fuel_missing_${facility}`, type: 'fuel_not_entered', severity: 'medium', title: '今月ガソリン代未入力', description: `${facility}の今月のガソリン代が未入力です。`, facility, created_at: now });
    }
  });

  // ガソリン代領収書未添付
  fuelCosts.forEach(f => {
    if (!f.receipt_image_url) {
      alerts.push({ id: `fuel_receipt_${f.id}`, type: 'fuel_receipt_missing', severity: 'low', title: 'ガソリン代領収書未添付', description: `${f.facility}（${formatMonthKey(f.target_month)}）の領収書画像が未添付です。`, facility: f.facility, created_at: now });
    }
  });

  // タスク
  tasks.forEach(t => {
    if (t.status !== '対応完了') {
      const due = t.due_date ? new Date(t.due_date) : null;
      const isOverdue = due && due < new Date();
      if (isOverdue) {
        alerts.push({ id: `task_overdue_${t.id}`, type: 'task_overdue', severity: 'high', title: '期限切れタスク', description: `「${t.task_title}」の対応期限が過ぎています。`, vehicle_id: t.vehicle_id ?? undefined, facility: t.facility ?? undefined, related_date: t.due_date ?? undefined, created_at: now });
      } else if (t.status === '未対応') {
        alerts.push({ id: `task_pending_${t.id}`, type: 'task_pending', severity: 'medium', title: '未対応タスク', description: `「${t.task_title}」が未対応です。`, vehicle_id: t.vehicle_id ?? undefined, facility: t.facility ?? undefined, related_date: t.due_date ?? undefined, created_at: now });
      }
    }
  });

  return alerts.sort((a, b) => {
    const order = { high: 0, medium: 1, low: 2 };
    return order[a.severity] - order[b.severity];
  });
}

export const useVehicleFilter = (vehicles: Vehicle[], mileageHistories: MonthlyMileageHistory[]) => {
  const currentMonthKey = formatMonthKey(getCurrentMonth());
  const [filter, setFilter] = useState<VehicleFilter>({
    facility: '',
    status: '',
    inspection_soon: false,
    inspection_expired: false,
    insurance_soon: false,
    insurance_expired: false,
    repairing: false,
    disposal_planned: false,
    mileage_not_entered: false,
    replacement_candidate: false,
    search: '',
  });

  const filtered = vehicles.filter(v => {
    if (filter.facility && v.facility !== filter.facility) return false;
    if (filter.status && v.status !== filter.status) return false;
    if (filter.inspection_soon && !isSoon(v.next_inspection_date, 30)) return false;
    if (filter.inspection_expired && !isExpired(v.next_inspection_date)) return false;
    if (filter.insurance_soon && !isSoon(v.insurance_expiry_date, 30)) return false;
    if (filter.insurance_expired && !isExpired(v.insurance_expiry_date)) return false;
    if (filter.repairing && v.status !== '修理中') return false;
    if (filter.disposal_planned && v.status !== '廃車予定') return false;
    if (filter.mileage_not_entered) {
      const hasEntry = mileageHistories.some(m => m.vehicle_id === v.id && formatMonthKey(m.target_month) === currentMonthKey);
      if (hasEntry) return false;
    }
    if (filter.replacement_candidate) {
      const isCandidate = (v.current_mileage != null && v.current_mileage >= 100000) || v.status === '廃車予定' || (v.model_year != null && new Date().getFullYear() - v.model_year >= 8);
      if (!isCandidate) return false;
    }
    if (filter.search) {
      const q = filter.search.toLowerCase();
      const match = [v.vehicle_name, v.car_model, v.license_plate, v.facility, v.manager_name].some(s => s?.toLowerCase().includes(q));
      if (!match) return false;
    }
    return true;
  });

  return { filter, setFilter, filtered };
};
