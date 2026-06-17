import { supabase, isSupabaseConfigured } from '../lib/supabase';
import type { Vehicle } from '../types';
import { mockVehicles } from '../data/mockData';

let localVehicles: Vehicle[] = [...mockVehicles];

export const vehicleRepository = {
  async getAll(): Promise<Vehicle[]> {
    if (!isSupabaseConfigured()) return [...localVehicles];
    const { data, error } = await supabase.from('vehicles').select('*').order('facility').order('vehicle_name');
    if (error) throw error;
    return data as Vehicle[];
  },

  async getById(id: string): Promise<Vehicle | null> {
    if (!isSupabaseConfigured()) return localVehicles.find(v => v.id === id) ?? null;
    const { data, error } = await supabase.from('vehicles').select('*').eq('id', id).single();
    if (error) throw error;
    return data as Vehicle;
  },

  async create(vehicle: Omit<Vehicle, 'id' | 'created_at' | 'updated_at'>): Promise<Vehicle> {
    if (!isSupabaseConfigured()) {
      const newVehicle: Vehicle = {
        ...vehicle,
        id: `v${Date.now()}`,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      };
      localVehicles = [...localVehicles, newVehicle];
      return newVehicle;
    }
    const { data, error } = await supabase.from('vehicles').insert(vehicle).select().single();
    if (error) throw error;
    return data as Vehicle;
  },

  async update(id: string, updates: Partial<Vehicle>): Promise<Vehicle> {
    const updatedAt = new Date().toISOString();
    if (!isSupabaseConfigured()) {
      localVehicles = localVehicles.map(v =>
        v.id === id ? { ...v, ...updates, updated_at: updatedAt } : v
      );
      return localVehicles.find(v => v.id === id)!;
    }
    const { data, error } = await supabase
      .from('vehicles')
      .update({ ...updates, updated_at: updatedAt })
      .eq('id', id)
      .select()
      .single();
    if (error) throw error;
    return data as Vehicle;
  },

  async delete(id: string): Promise<void> {
    if (!isSupabaseConfigured()) {
      localVehicles = localVehicles.filter(v => v.id !== id);
      return;
    }
    const { error } = await supabase.from('vehicles').delete().eq('id', id);
    if (error) throw error;
  },
};
