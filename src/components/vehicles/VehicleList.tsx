import { useState } from 'react';
import { Search, Filter, ChevronDown, ChevronUp, Plus, AlertTriangle, CheckCircle2, Clock } from 'lucide-react';
import type { Vehicle, VehicleFilter, MonthlyMileageHistory } from '../../types';
import { FACILITIES, VEHICLE_STATUSES } from '../../types';
import { VehicleStatusBadge } from '../common/Badge';
import { formatDate, formatKm, isExpired, isSoon, formatMonthKey, getCurrentMonth } from '../../utils/dateUtils';

interface VehicleListProps {
  vehicles: Vehicle[];
  mileageHistories: MonthlyMileageHistory[];
  selectedId: string | null;
  onSelect: (vehicle: Vehicle) => void;
  filter: VehicleFilter;
  onFilterChange: (filter: VehicleFilter) => void;
  onAddVehicle: () => void;
}

export const VehicleList = ({ vehicles, mileageHistories, selectedId, onSelect, filter, onFilterChange, onAddVehicle }: VehicleListProps) => {
  const [showFilters, setShowFilters] = useState(false);
  const currentMonthKey = formatMonthKey(getCurrentMonth());

  const inspectionStatus = (v: Vehicle) => {
    if (!v.next_inspection_date) return 'none';
    if (isExpired(v.next_inspection_date)) return 'expired';
    if (isSoon(v.next_inspection_date, 30)) return 'soon';
    return 'ok';
  };

  const mileageEntered = (v: Vehicle) =>
    mileageHistories.some(m => m.vehicle_id === v.id && formatMonthKey(m.target_month) === currentMonthKey);

  const getInspectionBadge = (v: Vehicle) => {
    const s = inspectionStatus(v);
    if (s === 'expired') return <span className="inline-flex items-center gap-0.5 text-xs text-red-700 bg-red-50 px-1.5 py-0.5 rounded"><AlertTriangle size={11} />車検切れ</span>;
    if (s === 'soon') return <span className="inline-flex items-center gap-0.5 text-xs text-amber-700 bg-amber-50 px-1.5 py-0.5 rounded"><Clock size={11} />車検近</span>;
    return null;
  };

  return (
    <div className="flex flex-col h-full bg-white">
      {/* ヘッダー */}
      <div className="px-3 pt-3 pb-2 border-b border-gray-100 space-y-2">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-semibold text-gray-800">車両一覧</h2>
          <div className="flex items-center gap-1">
            <span className="text-xs text-gray-500 bg-gray-100 px-2 py-0.5 rounded-full">{vehicles.length}台</span>
            <button onClick={onAddVehicle} className="p-1.5 rounded-lg bg-blue-600 text-white hover:bg-blue-700 transition-colors" title="車両を追加">
              <Plus size={14} />
            </button>
          </div>
        </div>

        {/* 検索 */}
        <div className="relative">
          <Search size={14} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-gray-400" />
          <input
            type="text"
            placeholder="車両名・施設で検索"
            value={filter.search}
            onChange={e => onFilterChange({ ...filter, search: e.target.value })}
            className="w-full pl-8 pr-3 py-1.5 text-xs border border-gray-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-blue-400"
          />
        </div>

        {/* フィルタートグル */}
        <button
          onClick={() => setShowFilters(!showFilters)}
          className="flex items-center gap-1 text-xs text-gray-600 hover:text-gray-800 w-full"
        >
          <Filter size={12} />
          <span>絞り込み</span>
          {showFilters ? <ChevronUp size={12} className="ml-auto" /> : <ChevronDown size={12} className="ml-auto" />}
        </button>

        {/* フィルターパネル */}
        {showFilters && (
          <div className="space-y-2 pb-1">
            <div className="grid grid-cols-2 gap-1.5">
              <div>
                <label className="text-xs text-gray-500">施設</label>
                <select
                  value={filter.facility}
                  onChange={e => onFilterChange({ ...filter, facility: e.target.value })}
                  className="w-full mt-0.5 px-2 py-1 text-xs border border-gray-200 rounded focus:outline-none"
                >
                  <option value="">全施設</option>
                  {FACILITIES.map(f => <option key={f} value={f}>{f}</option>)}
                </select>
              </div>
              <div>
                <label className="text-xs text-gray-500">ステータス</label>
                <select
                  value={filter.status}
                  onChange={e => onFilterChange({ ...filter, status: e.target.value })}
                  className="w-full mt-0.5 px-2 py-1 text-xs border border-gray-200 rounded focus:outline-none"
                >
                  <option value="">全て</option>
                  {VEHICLE_STATUSES.map(s => <option key={s} value={s}>{s}</option>)}
                </select>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-x-2 gap-y-1">
              {([
                ['inspection_soon', '車検30日以内'],
                ['inspection_expired', '車検期限切れ'],
                ['insurance_soon', '保険更新30日以内'],
                ['insurance_expired', '保険期限切れ'],
                ['repairing', '修理中'],
                ['disposal_planned', '廃車予定'],
                ['mileage_not_entered', '走行距離未入力'],
                ['replacement_candidate', '買い替え候補'],
              ] as [keyof VehicleFilter, string][]).map(([key, label]) => (
                <label key={key} className="flex items-center gap-1.5 text-xs text-gray-600 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={!!filter[key]}
                    onChange={e => onFilterChange({ ...filter, [key]: e.target.checked })}
                    className="w-3 h-3 rounded"
                  />
                  {label}
                </label>
              ))}
            </div>
            <button
              onClick={() => onFilterChange({ facility: '', status: '', inspection_soon: false, inspection_expired: false, insurance_soon: false, insurance_expired: false, repairing: false, disposal_planned: false, mileage_not_entered: false, replacement_candidate: false, search: '' })}
              className="text-xs text-blue-600 hover:text-blue-800"
            >
              絞り込みをリセット
            </button>
          </div>
        )}
      </div>

      {/* 車両リスト */}
      <div className="flex-1 overflow-y-auto scrollbar-thin">
        {vehicles.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-32 text-gray-400">
            <p className="text-sm">車両が見つかりません</p>
          </div>
        ) : (
          <div className="divide-y divide-gray-50">
            {vehicles.map(v => {
              const entered = mileageEntered(v);
              const isSelected = v.id === selectedId;
              return (
                <button
                  key={v.id}
                  onClick={() => onSelect(v)}
                  className={`w-full text-left px-3 py-2.5 hover:bg-blue-50 transition-colors ${isSelected ? 'bg-blue-50 border-l-2 border-blue-500' : ''}`}
                >
                  <div className="flex items-start justify-between gap-2 mb-1">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="text-xs font-semibold text-gray-900 truncate">{v.vehicle_name}</span>
                        <VehicleStatusBadge status={v.status} />
                      </div>
                      <div className="text-xs text-gray-500 mt-0.5 truncate">{v.car_model}</div>
                    </div>
                    <div className="flex-shrink-0">
                      {entered
                        ? <span title="今月走行距離入力済み"><CheckCircle2 size={14} className="text-green-500" /></span>
                        : v.status === '使用中' ? <span title="今月走行距離未入力"><AlertTriangle size={14} className="text-amber-500" /></span> : null
                      }
                    </div>
                  </div>

                  <div className="text-xs text-gray-500 space-y-0.5">
                    <div className="flex items-center gap-1">
                      <span className="text-gray-400">📍</span>
                      <span className="truncate">{v.facility}</span>
                    </div>
                    <div className="flex items-center gap-1">
                      <span className="text-gray-400">🚗</span>
                      <span>{v.license_plate}</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span>{v.current_mileage != null ? formatKm(v.current_mileage) : '走行距離未設定'}</span>
                      {getInspectionBadge(v)}
                    </div>
                    {v.next_inspection_date && (
                      <div className="text-gray-400">
                        車検: {formatDate(v.next_inspection_date)}
                      </div>
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
