import { useState } from 'react';
import { LayoutDashboard, Car, Download, RefreshCw, Database } from 'lucide-react';
import { VehicleList } from './components/vehicles/VehicleList';
import { VehicleDetail } from './components/vehicles/VehicleDetail';
import { AddVehicleModal } from './components/vehicles/AddVehicleModal';
import { HistoryTabs } from './components/history/HistoryTabs';
import { AlertPanel } from './components/alerts/AlertPanel';
import { Dashboard } from './components/dashboard/Dashboard';
import { useAppData, useVehicleFilter } from './hooks/useAppData';
import { isSupabaseConfigured } from './lib/supabase';
import type { Vehicle } from './types';
import {
  exportVehicles,
  exportMileageHistories,
  exportRepairHistories,
  exportTireHistories,
  exportInsuranceHistories,
  exportAccidentHistories,
  exportFuelCosts,
} from './utils/exportUtils';

type View = 'main' | 'dashboard';

function App() {
  const {
    vehicles, setVehicles,
    mileageHistories, setMileageHistories,
    repairHistories, setRepairHistories,
    tireHistories, setTireHistories,
    insuranceHistories, setInsuranceHistories,
    accidentHistories, setAccidentHistories,
    fuelCosts, setFuelCosts,
    tasks, setTasks,
    alerts,
    loading, error, reload,
  } = useAppData();

  const { filter, setFilter, filtered: filteredVehicles } = useVehicleFilter(vehicles, mileageHistories);
  const [selectedVehicle, setSelectedVehicle] = useState<Vehicle | null>(null);
  const [showAddModal, setShowAddModal] = useState(false);
  const [showExportMenu, setShowExportMenu] = useState(false);
  const [view, setView] = useState<View>('main');

  const handleVehicleUpdate = (updated: Vehicle) => {
    setVehicles(prev => prev.map(v => v.id === updated.id ? updated : v));
    setSelectedVehicle(updated);
  };

  const handleVehicleDelete = (id: string) => {
    setVehicles(prev => prev.filter(v => v.id !== id));
    setSelectedVehicle(null);
  };

  const handleVehicleAdd = (vehicle: Vehicle) => {
    setVehicles(prev => [...prev, vehicle]);
    setSelectedVehicle(vehicle);
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-screen bg-gray-100">
        <div className="text-center">
          <div className="w-8 h-8 border-4 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto mb-3" />
          <p className="text-sm text-gray-600">読み込み中...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex items-center justify-center h-screen bg-gray-100">
        <div className="text-center text-red-600 p-4">
          <p className="font-medium">エラーが発生しました</p>
          <p className="text-sm mt-1">{error}</p>
          <button onClick={reload} className="mt-3 px-4 py-2 bg-blue-600 text-white rounded-lg text-sm">再読み込み</button>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-screen bg-gray-100 overflow-hidden">
      {/* トップバー */}
      <header className="h-12 bg-white border-b border-gray-200 flex items-center px-4 gap-4 flex-shrink-0 shadow-sm">
        <div className="flex items-center gap-2">
          <Car size={20} className="text-blue-600" />
          <span className="font-bold text-sm text-gray-900">社用車管理システム</span>
          <span className="text-xs text-gray-400 hidden sm:block">喜仙グループ</span>
        </div>

        {!isSupabaseConfigured() && (
          <div className="flex items-center gap-1 text-xs text-amber-600 bg-amber-50 px-2 py-1 rounded border border-amber-200">
            <Database size={12} />
            <span>デモモード（モックデータ使用中）</span>
          </div>
        )}

        <div className="ml-auto flex items-center gap-2">
          <nav className="flex gap-1">
            <button
              onClick={() => setView('main')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${view === 'main' ? 'bg-blue-100 text-blue-700' : 'text-gray-600 hover:bg-gray-100'}`}
            >
              <Car size={14} /> 車両管理
            </button>
            <button
              onClick={() => setView('dashboard')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${view === 'dashboard' ? 'bg-blue-100 text-blue-700' : 'text-gray-600 hover:bg-gray-100'}`}
            >
              <LayoutDashboard size={14} /> ダッシュボード
            </button>
          </nav>

          <button onClick={reload} className="p-1.5 text-gray-500 hover:text-gray-700 hover:bg-gray-100 rounded-lg" title="再読み込み">
            <RefreshCw size={14} />
          </button>

          <div className="relative">
            <button
              onClick={() => setShowExportMenu(!showExportMenu)}
              className="flex items-center gap-1.5 px-3 py-1.5 bg-white border border-gray-300 rounded-lg text-xs font-medium text-gray-700 hover:bg-gray-50"
            >
              <Download size={14} /> エクスポート
            </button>
            {showExportMenu && (
              <div className="absolute right-0 top-full mt-1 bg-white border border-gray-200 rounded-xl shadow-lg z-50 py-1 min-w-48">
                {([
                  ['車両一覧', () => exportVehicles(vehicles)],
                  ['走行距離履歴', () => exportMileageHistories(mileageHistories)],
                  ['修理履歴', () => exportRepairHistories(repairHistories)],
                  ['タイヤ交換履歴', () => exportTireHistories(tireHistories)],
                  ['保険料履歴', () => exportInsuranceHistories(insuranceHistories)],
                  ['事故履歴', () => exportAccidentHistories(accidentHistories)],
                  ['施設別ガソリン代', () => exportFuelCosts(fuelCosts)],
                ] as [string, () => void][]).map(([label, fn]) => (
                  <button
                    key={label}
                    onClick={() => { fn(); setShowExportMenu(false); }}
                    className="w-full text-left px-4 py-2 text-xs text-gray-700 hover:bg-gray-50"
                  >
                    {label} (.csv)
                  </button>
                ))}
                <div className="my-1 border-t border-gray-100" />
                <button
                  onClick={() => {
                    exportVehicles(vehicles);
                    exportMileageHistories(mileageHistories);
                    exportRepairHistories(repairHistories);
                    exportFuelCosts(fuelCosts);
                    setShowExportMenu(false);
                  }}
                  className="w-full text-left px-4 py-2 text-xs text-blue-600 hover:bg-blue-50 font-medium"
                >
                  全データをエクスポート
                </button>
              </div>
            )}
          </div>
        </div>
      </header>

      {/* メインコンテンツ */}
      {view === 'dashboard' ? (
        <div className="flex-1 overflow-hidden flex">
          <Dashboard
            vehicles={vehicles}
            mileageHistories={mileageHistories}
            repairHistories={repairHistories}
            insuranceHistories={insuranceHistories}
            fuelCosts={fuelCosts}
            tasks={tasks}
          />
        </div>
      ) : (
        <div className="flex-1 overflow-hidden flex gap-0">
          {/* 左ペイン: 車両一覧 */}
          <div className="w-64 flex-shrink-0 border-r border-gray-200 bg-white overflow-hidden flex flex-col">
            <VehicleList
              vehicles={filteredVehicles}
              mileageHistories={mileageHistories}
              selectedId={selectedVehicle?.id ?? null}
              onSelect={setSelectedVehicle}
              filter={filter}
              onFilterChange={setFilter}
              onAddVehicle={() => setShowAddModal(true)}
            />
          </div>

          {/* 中央ペイン */}
          <div className="flex-1 flex flex-col overflow-hidden min-w-0">
            {/* 中央上: 車両詳細 */}
            <div className="h-80 flex-shrink-0 border-b border-gray-200 overflow-hidden">
              <VehicleDetail
                vehicle={selectedVehicle}
                onUpdate={handleVehicleUpdate}
                onDelete={handleVehicleDelete}
              />
            </div>

            {/* 中央下: 履歴タブ */}
            <div className="flex-1 overflow-hidden bg-white">
              <HistoryTabs
                vehicle={selectedVehicle}
                mileageHistories={mileageHistories}
                repairHistories={repairHistories}
                tireHistories={tireHistories}
                insuranceHistories={insuranceHistories}
                accidentHistories={accidentHistories}
                fuelCosts={fuelCosts}
                vehicles={vehicles}
                onMileageChange={(histories, updatedVehicle) => {
                  setMileageHistories(histories);
                  if (updatedVehicle) handleVehicleUpdate(updatedVehicle);
                }}
                onRepairChange={setRepairHistories}
                onTireChange={setTireHistories}
                onInsuranceChange={setInsuranceHistories}
                onAccidentChange={setAccidentHistories}
                onFuelCostChange={setFuelCosts}
              />
            </div>
          </div>

          {/* 右ペイン: アラート */}
          <div className="w-72 flex-shrink-0 border-l border-gray-200 bg-white overflow-hidden flex flex-col">
            <AlertPanel
              alerts={alerts}
              tasks={tasks}
              onTasksChange={setTasks}
            />
          </div>
        </div>
      )}

      {/* モーダル */}
      {showAddModal && (
        <AddVehicleModal
          isOpen={showAddModal}
          onClose={() => setShowAddModal(false)}
          onAdd={handleVehicleAdd}
        />
      )}

      {/* エクスポートメニュー外クリックで閉じる */}
      {showExportMenu && (
        <div className="fixed inset-0 z-40" onClick={() => setShowExportMenu(false)} />
      )}
    </div>
  );
}

export default App;
