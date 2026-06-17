import type { Vehicle, MonthlyMileageHistory, RepairHistory, TireHistory, InsuranceHistory, AccidentHistory, FacilityFuelCost } from '../types';
import { formatDate, formatMonth } from './dateUtils';

const downloadCsv = (content: string, filename: string) => {
  const bom = '\uFEFF';
  const blob = new Blob([bom + content], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
};

const toCsv = (rows: string[][]): string => {
  return rows.map(row => row.map(cell => `"${String(cell ?? '').replace(/"/g, '""')}"`).join(',')).join('\n');
};

export const exportVehicles = (vehicles: Vehicle[]) => {
  const headers = ['車両ID', '車両名', '車種', 'ナンバー', '所属施設', '使用目的', '定員数', '駐車場所', '管理責任者', '年式', '購入日', '購入金額', '購入区分', '現在走行距離', '車検実施日', '次回車検日', '保険会社', '保険満了日', 'ステータス', '廃車・売却日', '備考'];
  const rows = vehicles.map(v => [
    v.id, v.vehicle_name, v.car_model, v.license_plate, v.facility,
    v.usage_purpose ?? '', String(v.capacity ?? ''), v.parking_location ?? '',
    v.manager_name ?? '', String(v.model_year ?? ''), formatDate(v.purchase_date),
    String(v.purchase_price ?? ''), v.ownership_type ?? '', String(v.current_mileage ?? ''),
    formatDate(v.last_inspection_date), formatDate(v.next_inspection_date),
    v.insurance_company ?? '', formatDate(v.insurance_expiry_date),
    v.status, formatDate(v.disposal_date), v.notes ?? '',
  ]);
  downloadCsv(toCsv([headers, ...rows]), '車両一覧.csv');
};

export const exportMileageHistories = (histories: MonthlyMileageHistory[]) => {
  const headers = ['履歴ID', '車両ID', '対象月', '月末時点の総走行距離', '前月末の総走行距離', '当月走行距離', '入力日', '入力者', '備考'];
  const rows = histories.map(h => [
    h.id, h.vehicle_id, formatMonth(h.target_month),
    String(h.odometer_reading), String(h.previous_odometer_reading ?? ''),
    String(h.monthly_mileage ?? ''), formatDate(h.input_date),
    h.input_user ?? '', h.notes ?? '',
  ]);
  downloadCsv(toCsv([headers, ...rows]), '走行距離履歴.csv');
};

export const exportRepairHistories = (histories: RepairHistory[]) => {
  const headers = ['修理ID', '車両ID', '修理日', '修理内容', '修理金額', '修理業者', '備考'];
  const rows = histories.map(h => [
    h.id, h.vehicle_id, formatDate(h.repair_date), h.repair_detail,
    String(h.repair_cost), h.vendor_name ?? '', h.notes ?? '',
  ]);
  downloadCsv(toCsv([headers, ...rows]), '修理履歴.csv');
};

export const exportTireHistories = (histories: TireHistory[]) => {
  const headers = ['タイヤ交換ID', '車両ID', '交換日', '交換内容', '金額', '業者名', '備考'];
  const rows = histories.map(h => [
    h.id, h.vehicle_id, formatDate(h.exchange_date), h.exchange_detail,
    String(h.cost ?? ''), h.vendor_name ?? '', h.notes ?? '',
  ]);
  downloadCsv(toCsv([headers, ...rows]), 'タイヤ交換履歴.csv');
};

export const exportInsuranceHistories = (histories: InsuranceHistory[]) => {
  const headers = ['保険ID', '車両ID', '保険会社', '保険開始日', '保険満了日', '年間保険料', '補償内容メモ', '備考'];
  const rows = histories.map(h => [
    h.id, h.vehicle_id, h.insurance_company,
    formatDate(h.insurance_start_date), formatDate(h.insurance_expiry_date),
    String(h.annual_premium), h.coverage_memo ?? '', h.notes ?? '',
  ]);
  downloadCsv(toCsv([headers, ...rows]), '保険料履歴.csv');
};

export const exportAccidentHistories = (histories: AccidentHistory[]) => {
  const headers = ['事故ID', '車両ID', '事故日', '事故内容', '発生場所', '運転者', '相手方有無', '修理有無', '修理金額', '保険使用', '備考'];
  const rows = histories.map(h => [
    h.id, h.vehicle_id, formatDate(h.accident_date), h.accident_detail,
    h.location ?? '', h.driver_name ?? '',
    h.has_counterparty ? 'あり' : 'なし',
    h.has_repair ? 'あり' : 'なし',
    String(h.repair_cost ?? ''),
    h.used_insurance ? 'あり' : 'なし',
    h.notes ?? '',
  ]);
  downloadCsv(toCsv([headers, ...rows]), '事故履歴.csv');
};

export const exportFuelCosts = (fuelCosts: FacilityFuelCost[]) => {
  const headers = ['ガソリン代ID', '対象月', '施設名', 'ガソリン代合計', '施設内車両月間走行距離', '1kmあたり燃料コスト', '入力日', '入力者', '備考'];
  const rows = fuelCosts.map(f => [
    f.id, formatMonth(f.target_month), f.facility,
    String(f.fuel_cost), String(f.facility_monthly_mileage ?? ''),
    f.fuel_cost_per_km != null ? f.fuel_cost_per_km.toFixed(1) : '',
    formatDate(f.input_date), f.input_user ?? '', f.notes ?? '',
  ]);
  downloadCsv(toCsv([headers, ...rows]), '施設別ガソリン代.csv');
};
