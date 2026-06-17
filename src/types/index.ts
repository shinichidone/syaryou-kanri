// 施設
export const FACILITIES = [
  'デイサービス喜仙 昭栄町',
  'デイサービス喜仙 南花台',
  '訪問看護ステーション喜仙',
  'その他',
] as const;
export type Facility = typeof FACILITIES[number];

// 車両ステータス
export const VEHICLE_STATUSES = ['使用中', '修理中', '使用停止', '廃車予定', '売却済み'] as const;
export type VehicleStatus = typeof VEHICLE_STATUSES[number];

// 購入区分
export const OWNERSHIP_TYPES = ['購入', 'リース', 'レンタル', 'その他'] as const;
export type OwnershipType = typeof OWNERSHIP_TYPES[number];

// 使用目的
export const USAGE_PURPOSES = ['送迎', '訪問看護', '買い出し', '管理者移動', 'その他'] as const;
export type UsagePurpose = typeof USAGE_PURPOSES[number];

// タイヤ交換内容
export const TIRE_EXCHANGE_TYPES = [
  '夏タイヤ交換',
  '冬タイヤ交換',
  'タイヤローテーション',
  'パンク修理',
  'その他',
] as const;
export type TireExchangeType = typeof TIRE_EXCHANGE_TYPES[number];

// タスク種別
export const TASK_TYPES = [
  '車検',
  '保険更新',
  '修理',
  'タイヤ交換',
  '走行距離更新',
  'ガソリン代入力',
  '事故対応',
  'その他',
] as const;
export type TaskType = typeof TASK_TYPES[number];

// タスク対応状況
export const TASK_STATUSES = ['未対応', '確認中', '予約済み', '対応完了', '保留'] as const;
export type TaskStatus = typeof TASK_STATUSES[number];

// アラート重要度
export type AlertSeverity = 'high' | 'medium' | 'low';

// アラート種別
export type AlertType =
  | 'inspection_expired'
  | 'inspection_soon'
  | 'insurance_expired'
  | 'insurance_soon'
  | 'mileage_not_entered'
  | 'mileage_decreased'
  | 'mileage_abnormal'
  | 'mileage_over_100k'
  | 'fuel_not_entered'
  | 'fuel_increased'
  | 'fuel_cost_high'
  | 'repair_doc_missing'
  | 'insurance_doc_missing'
  | 'meter_image_missing'
  | 'fuel_receipt_missing'
  | 'task_overdue'
  | 'task_pending'
  | 'replacement_candidate';

// 車両マスタ
export interface Vehicle {
  id: string;
  vehicle_name: string;
  car_model: string;
  license_plate: string;
  facility: string;
  usage_purpose: UsagePurpose | null;
  capacity: number | null;
  parking_location: string | null;
  manager_name: string | null;
  model_year: number | null;
  purchase_date: string | null;
  purchase_price: number | null;
  ownership_type: OwnershipType | null;
  current_mileage: number | null;
  last_inspection_date: string | null;
  next_inspection_date: string | null;
  insurance_company: string | null;
  insurance_expiry_date: string | null;
  status: VehicleStatus;
  disposal_date: string | null;
  notes: string | null;
  created_at: string;
  updated_at: string;
}

// 月次走行距離履歴
export interface MonthlyMileageHistory {
  id: string;
  vehicle_id: string;
  target_month: string; // YYYY-MM-DD (月初日)
  odometer_reading: number;
  previous_odometer_reading: number | null;
  monthly_mileage: number | null;
  meter_image_url: string | null;
  input_date: string | null;
  input_user: string | null;
  notes: string | null;
  created_at: string;
  updated_at: string;
}

// 修理履歴
export interface RepairHistory {
  id: string;
  vehicle_id: string;
  repair_date: string;
  repair_detail: string;
  repair_cost: number;
  vendor_name: string | null;
  estimate_image_url: string | null;
  invoice_image_url: string | null;
  receipt_image_url: string | null;
  notes: string | null;
  created_at: string;
  updated_at: string;
}

// タイヤ交換履歴
export interface TireHistory {
  id: string;
  vehicle_id: string;
  exchange_date: string;
  exchange_detail: TireExchangeType;
  cost: number | null;
  vendor_name: string | null;
  document_image_url: string | null;
  notes: string | null;
  created_at: string;
  updated_at: string;
}

// 保険料履歴
export interface InsuranceHistory {
  id: string;
  vehicle_id: string;
  insurance_company: string;
  insurance_start_date: string;
  insurance_expiry_date: string;
  annual_premium: number;
  coverage_memo: string | null;
  insurance_document_url: string | null;
  notes: string | null;
  created_at: string;
  updated_at: string;
}

// 事故履歴
export interface AccidentHistory {
  id: string;
  vehicle_id: string;
  accident_date: string;
  accident_detail: string;
  location: string | null;
  driver_name: string | null;
  has_counterparty: boolean;
  has_repair: boolean;
  repair_cost: number | null;
  used_insurance: boolean;
  accident_image_url: string | null;
  notes: string | null;
  created_at: string;
  updated_at: string;
}

// 施設別月次ガソリン代
export interface FacilityFuelCost {
  id: string;
  target_month: string; // YYYY-MM-DD (月初日)
  facility: string;
  fuel_cost: number;
  facility_monthly_mileage: number | null;
  fuel_cost_per_km: number | null;
  receipt_image_url: string | null;
  input_date: string | null;
  input_user: string | null;
  notes: string | null;
  created_at: string;
  updated_at: string;
}

// 対応タスク
export interface ActionTask {
  id: string;
  vehicle_id: string | null;
  facility: string | null;
  task_type: TaskType;
  task_title: string;
  due_date: string | null;
  status: TaskStatus;
  assigned_to: string | null;
  notes: string | null;
  created_at: string;
  updated_at: string;
}

// アラート（フロント計算）
export interface Alert {
  id: string;
  type: AlertType;
  severity: AlertSeverity;
  title: string;
  description: string;
  vehicle_id?: string;
  vehicle_name?: string;
  facility?: string;
  related_date?: string;
  created_at: string;
}

// フィルター状態
export interface VehicleFilter {
  facility: string;
  status: string;
  inspection_soon: boolean;
  inspection_expired: boolean;
  insurance_soon: boolean;
  insurance_expired: boolean;
  repairing: boolean;
  disposal_planned: boolean;
  mileage_not_entered: boolean;
  replacement_candidate: boolean;
  search: string;
}

// 権限
export const ROLES = ['管理者', '施設管理者', '現場スタッフ'] as const;
export type UserRole = typeof ROLES[number];

export interface AppUser {
  id: string;
  name: string;
  role: UserRole;
  facility?: string;
}
