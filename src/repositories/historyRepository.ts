import { supabase, isSupabaseConfigured } from '../lib/supabase';
import type {
  MonthlyMileageHistory,
  RepairHistory,
  TireHistory,
  InsuranceHistory,
  AccidentHistory,
  FacilityFuelCost,
  ActionTask,
} from '../types';
import {
  mockMileageHistories,
  mockRepairHistories,
  mockTireHistories,
  mockInsuranceHistories,
  mockAccidentHistories,
  mockFuelCosts,
  mockTasks,
} from '../data/mockData';

// ローカルデータ
let localMileage: MonthlyMileageHistory[] = [...mockMileageHistories];
let localRepairs: RepairHistory[] = [...mockRepairHistories];
let localTires: TireHistory[] = [...mockTireHistories];
let localInsurance: InsuranceHistory[] = [...mockInsuranceHistories];
let localAccidents: AccidentHistory[] = [...mockAccidentHistories];
let localFuel: FacilityFuelCost[] = [...mockFuelCosts];
let localTasks: ActionTask[] = [...mockTasks];

const genId = () => `${Date.now()}_${Math.random().toString(36).slice(2)}`;
const nowStr = () => new Date().toISOString();

// --- 月次走行距離 ---
export const mileageRepository = {
  async getByVehicleId(vehicleId: string): Promise<MonthlyMileageHistory[]> {
    if (!isSupabaseConfigured()) {
      return localMileage.filter(m => m.vehicle_id === vehicleId).sort((a, b) => b.target_month.localeCompare(a.target_month));
    }
    const { data, error } = await supabase.from('monthly_mileage_histories').select('*').eq('vehicle_id', vehicleId).order('target_month', { ascending: false });
    if (error) throw error;
    return data as MonthlyMileageHistory[];
  },

  async getAll(): Promise<MonthlyMileageHistory[]> {
    if (!isSupabaseConfigured()) return [...localMileage];
    const { data, error } = await supabase.from('monthly_mileage_histories').select('*').order('target_month', { ascending: false });
    if (error) throw error;
    return data as MonthlyMileageHistory[];
  },

  async create(record: Omit<MonthlyMileageHistory, 'id' | 'created_at' | 'updated_at'>): Promise<MonthlyMileageHistory> {
    const existing = localMileage.find(m => m.vehicle_id === record.vehicle_id && m.target_month.startsWith(record.target_month.slice(0, 7)));
    if (existing && !isSupabaseConfigured()) throw new Error('同じ車両・同じ月の走行距離記録がすでに存在します。');

    if (!isSupabaseConfigured()) {
      const newRecord: MonthlyMileageHistory = { ...record, id: genId(), created_at: nowStr(), updated_at: nowStr() };
      localMileage = [...localMileage, newRecord];
      return newRecord;
    }
    const { data, error } = await supabase.from('monthly_mileage_histories').insert(record).select().single();
    if (error) throw error;
    return data as MonthlyMileageHistory;
  },

  async update(id: string, updates: Partial<MonthlyMileageHistory>): Promise<MonthlyMileageHistory> {
    if (!isSupabaseConfigured()) {
      localMileage = localMileage.map(m => m.id === id ? { ...m, ...updates, updated_at: nowStr() } : m);
      return localMileage.find(m => m.id === id)!;
    }
    const { data, error } = await supabase.from('monthly_mileage_histories').update({ ...updates, updated_at: nowStr() }).eq('id', id).select().single();
    if (error) throw error;
    return data as MonthlyMileageHistory;
  },

  async delete(id: string): Promise<void> {
    if (!isSupabaseConfigured()) { localMileage = localMileage.filter(m => m.id !== id); return; }
    const { error } = await supabase.from('monthly_mileage_histories').delete().eq('id', id);
    if (error) throw error;
  },
};

// --- 修理履歴 ---
export const repairRepository = {
  async getByVehicleId(vehicleId: string): Promise<RepairHistory[]> {
    if (!isSupabaseConfigured()) return localRepairs.filter(r => r.vehicle_id === vehicleId).sort((a, b) => b.repair_date.localeCompare(a.repair_date));
    const { data, error } = await supabase.from('repair_histories').select('*').eq('vehicle_id', vehicleId).order('repair_date', { ascending: false });
    if (error) throw error;
    return data as RepairHistory[];
  },

  async getAll(): Promise<RepairHistory[]> {
    if (!isSupabaseConfigured()) return [...localRepairs];
    const { data, error } = await supabase.from('repair_histories').select('*').order('repair_date', { ascending: false });
    if (error) throw error;
    return data as RepairHistory[];
  },

  async create(record: Omit<RepairHistory, 'id' | 'created_at' | 'updated_at'>): Promise<RepairHistory> {
    if (!isSupabaseConfigured()) {
      const newRecord: RepairHistory = { ...record, id: genId(), created_at: nowStr(), updated_at: nowStr() };
      localRepairs = [...localRepairs, newRecord];
      return newRecord;
    }
    const { data, error } = await supabase.from('repair_histories').insert(record).select().single();
    if (error) throw error;
    return data as RepairHistory;
  },

  async update(id: string, updates: Partial<RepairHistory>): Promise<RepairHistory> {
    if (!isSupabaseConfigured()) {
      localRepairs = localRepairs.map(r => r.id === id ? { ...r, ...updates, updated_at: nowStr() } : r);
      return localRepairs.find(r => r.id === id)!;
    }
    const { data, error } = await supabase.from('repair_histories').update({ ...updates, updated_at: nowStr() }).eq('id', id).select().single();
    if (error) throw error;
    return data as RepairHistory;
  },

  async delete(id: string): Promise<void> {
    if (!isSupabaseConfigured()) { localRepairs = localRepairs.filter(r => r.id !== id); return; }
    const { error } = await supabase.from('repair_histories').delete().eq('id', id);
    if (error) throw error;
  },
};

// --- タイヤ交換履歴 ---
export const tireRepository = {
  async getByVehicleId(vehicleId: string): Promise<TireHistory[]> {
    if (!isSupabaseConfigured()) return localTires.filter(t => t.vehicle_id === vehicleId).sort((a, b) => b.exchange_date.localeCompare(a.exchange_date));
    const { data, error } = await supabase.from('tire_histories').select('*').eq('vehicle_id', vehicleId).order('exchange_date', { ascending: false });
    if (error) throw error;
    return data as TireHistory[];
  },

  async create(record: Omit<TireHistory, 'id' | 'created_at' | 'updated_at'>): Promise<TireHistory> {
    if (!isSupabaseConfigured()) {
      const newRecord: TireHistory = { ...record, id: genId(), created_at: nowStr(), updated_at: nowStr() };
      localTires = [...localTires, newRecord];
      return newRecord;
    }
    const { data, error } = await supabase.from('tire_histories').insert(record).select().single();
    if (error) throw error;
    return data as TireHistory;
  },

  async delete(id: string): Promise<void> {
    if (!isSupabaseConfigured()) { localTires = localTires.filter(t => t.id !== id); return; }
    const { error } = await supabase.from('tire_histories').delete().eq('id', id);
    if (error) throw error;
  },
};

// --- 保険料履歴 ---
export const insuranceRepository = {
  async getByVehicleId(vehicleId: string): Promise<InsuranceHistory[]> {
    if (!isSupabaseConfigured()) return localInsurance.filter(i => i.vehicle_id === vehicleId).sort((a, b) => b.insurance_start_date.localeCompare(a.insurance_start_date));
    const { data, error } = await supabase.from('insurance_histories').select('*').eq('vehicle_id', vehicleId).order('insurance_start_date', { ascending: false });
    if (error) throw error;
    return data as InsuranceHistory[];
  },

  async getAll(): Promise<InsuranceHistory[]> {
    if (!isSupabaseConfigured()) return [...localInsurance];
    const { data, error } = await supabase.from('insurance_histories').select('*');
    if (error) throw error;
    return data as InsuranceHistory[];
  },

  async create(record: Omit<InsuranceHistory, 'id' | 'created_at' | 'updated_at'>): Promise<InsuranceHistory> {
    if (!isSupabaseConfigured()) {
      const newRecord: InsuranceHistory = { ...record, id: genId(), created_at: nowStr(), updated_at: nowStr() };
      localInsurance = [...localInsurance, newRecord];
      return newRecord;
    }
    const { data, error } = await supabase.from('insurance_histories').insert(record).select().single();
    if (error) throw error;
    return data as InsuranceHistory;
  },

  async delete(id: string): Promise<void> {
    if (!isSupabaseConfigured()) { localInsurance = localInsurance.filter(i => i.id !== id); return; }
    const { error } = await supabase.from('insurance_histories').delete().eq('id', id);
    if (error) throw error;
  },
};

// --- 事故履歴 ---
export const accidentRepository = {
  async getByVehicleId(vehicleId: string): Promise<AccidentHistory[]> {
    if (!isSupabaseConfigured()) return localAccidents.filter(a => a.vehicle_id === vehicleId).sort((a, b) => b.accident_date.localeCompare(a.accident_date));
    const { data, error } = await supabase.from('accident_histories').select('*').eq('vehicle_id', vehicleId).order('accident_date', { ascending: false });
    if (error) throw error;
    return data as AccidentHistory[];
  },

  async create(record: Omit<AccidentHistory, 'id' | 'created_at' | 'updated_at'>): Promise<AccidentHistory> {
    if (!isSupabaseConfigured()) {
      const newRecord: AccidentHistory = { ...record, id: genId(), created_at: nowStr(), updated_at: nowStr() };
      localAccidents = [...localAccidents, newRecord];
      return newRecord;
    }
    const { data, error } = await supabase.from('accident_histories').insert(record).select().single();
    if (error) throw error;
    return data as AccidentHistory;
  },

  async delete(id: string): Promise<void> {
    if (!isSupabaseConfigured()) { localAccidents = localAccidents.filter(a => a.id !== id); return; }
    const { error } = await supabase.from('accident_histories').delete().eq('id', id);
    if (error) throw error;
  },
};

// --- 施設別ガソリン代 ---
export const fuelCostRepository = {
  async getAll(): Promise<FacilityFuelCost[]> {
    if (!isSupabaseConfigured()) return [...localFuel];
    const { data, error } = await supabase.from('facility_fuel_costs').select('*').order('target_month', { ascending: false });
    if (error) throw error;
    return data as FacilityFuelCost[];
  },

  async getByFacility(facility: string): Promise<FacilityFuelCost[]> {
    if (!isSupabaseConfigured()) return localFuel.filter(f => f.facility === facility).sort((a, b) => b.target_month.localeCompare(a.target_month));
    const { data, error } = await supabase.from('facility_fuel_costs').select('*').eq('facility', facility).order('target_month', { ascending: false });
    if (error) throw error;
    return data as FacilityFuelCost[];
  },

  async create(record: Omit<FacilityFuelCost, 'id' | 'created_at' | 'updated_at'>): Promise<FacilityFuelCost> {
    const existing = localFuel.find(f => f.facility === record.facility && f.target_month.startsWith(record.target_month.slice(0, 7)));
    if (existing && !isSupabaseConfigured()) throw new Error('同じ施設・同じ月のガソリン代記録がすでに存在します。');
    if (!isSupabaseConfigured()) {
      const newRecord: FacilityFuelCost = { ...record, id: genId(), created_at: nowStr(), updated_at: nowStr() };
      localFuel = [...localFuel, newRecord];
      return newRecord;
    }
    const { data, error } = await supabase.from('facility_fuel_costs').insert(record).select().single();
    if (error) throw error;
    return data as FacilityFuelCost;
  },

  async update(id: string, updates: Partial<FacilityFuelCost>): Promise<FacilityFuelCost> {
    if (!isSupabaseConfigured()) {
      localFuel = localFuel.map(f => f.id === id ? { ...f, ...updates, updated_at: nowStr() } : f);
      return localFuel.find(f => f.id === id)!;
    }
    const { data, error } = await supabase.from('facility_fuel_costs').update({ ...updates, updated_at: nowStr() }).eq('id', id).select().single();
    if (error) throw error;
    return data as FacilityFuelCost;
  },

  async delete(id: string): Promise<void> {
    if (!isSupabaseConfigured()) { localFuel = localFuel.filter(f => f.id !== id); return; }
    const { error } = await supabase.from('facility_fuel_costs').delete().eq('id', id);
    if (error) throw error;
  },
};

// --- 対応タスク ---
export const taskRepository = {
  async getAll(): Promise<ActionTask[]> {
    if (!isSupabaseConfigured()) return [...localTasks];
    const { data, error } = await supabase.from('action_tasks').select('*').order('due_date');
    if (error) throw error;
    return data as ActionTask[];
  },

  async create(record: Omit<ActionTask, 'id' | 'created_at' | 'updated_at'>): Promise<ActionTask> {
    if (!isSupabaseConfigured()) {
      const newRecord: ActionTask = { ...record, id: genId(), created_at: nowStr(), updated_at: nowStr() };
      localTasks = [...localTasks, newRecord];
      return newRecord;
    }
    const { data, error } = await supabase.from('action_tasks').insert(record).select().single();
    if (error) throw error;
    return data as ActionTask;
  },

  async update(id: string, updates: Partial<ActionTask>): Promise<ActionTask> {
    if (!isSupabaseConfigured()) {
      localTasks = localTasks.map(t => t.id === id ? { ...t, ...updates, updated_at: nowStr() } : t);
      return localTasks.find(t => t.id === id)!;
    }
    const { data, error } = await supabase.from('action_tasks').update({ ...updates, updated_at: nowStr() }).eq('id', id).select().single();
    if (error) throw error;
    return data as ActionTask;
  },

  async delete(id: string): Promise<void> {
    if (!isSupabaseConfigured()) { localTasks = localTasks.filter(t => t.id !== id); return; }
    const { error } = await supabase.from('action_tasks').delete().eq('id', id);
    if (error) throw error;
  },
};
