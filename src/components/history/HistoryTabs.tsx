import { useState } from 'react';
import type { Vehicle, MonthlyMileageHistory, RepairHistory, TireHistory, InsuranceHistory, AccidentHistory, FacilityFuelCost } from '../../types';
import { MileageHistoryTab } from './MileageHistoryTab';
import { RepairHistoryTab } from './RepairHistoryTab';
import { TireHistoryTab } from './TireHistoryTab';
import { InsuranceHistoryTab } from './InsuranceHistoryTab';
import { AccidentHistoryTab } from './AccidentHistoryTab';
import { FuelCostTab } from './FuelCostTab';

const TABS = ['走行距離履歴', '修理履歴', 'タイヤ交換', '保険料履歴', '事故履歴', '施設別ガソリン代'] as const;
type Tab = typeof TABS[number];

interface HistoryTabsProps {
  vehicle: Vehicle | null;
  mileageHistories: MonthlyMileageHistory[];
  repairHistories: RepairHistory[];
  tireHistories: TireHistory[];
  insuranceHistories: InsuranceHistory[];
  accidentHistories: AccidentHistory[];
  fuelCosts: FacilityFuelCost[];
  vehicles: Vehicle[];
  onMileageChange: (histories: MonthlyMileageHistory[], updatedVehicle?: Vehicle) => void;
  onRepairChange: (histories: RepairHistory[]) => void;
  onTireChange: (histories: TireHistory[]) => void;
  onInsuranceChange: (histories: InsuranceHistory[]) => void;
  onAccidentChange: (histories: AccidentHistory[]) => void;
  onFuelCostChange: (costs: FacilityFuelCost[]) => void;
}

export const HistoryTabs = ({
  vehicle,
  mileageHistories,
  repairHistories,
  tireHistories,
  insuranceHistories,
  accidentHistories,
  fuelCosts,
  vehicles,
  onMileageChange,
  onRepairChange,
  onTireChange,
  onInsuranceChange,
  onAccidentChange,
  onFuelCostChange,
}: HistoryTabsProps) => {
  const [activeTab, setActiveTab] = useState<Tab>('走行距離履歴');

  return (
    <div className="flex flex-col h-full bg-white">
      {/* タブバー */}
      <div className="flex overflow-x-auto border-b border-gray-200 bg-white">
        {TABS.map(tab => (
          <button
            key={tab}
            onClick={() => setActiveTab(tab)}
            className={`flex-shrink-0 px-3 py-2 text-xs font-medium whitespace-nowrap border-b-2 transition-colors ${
              activeTab === tab
                ? 'border-blue-500 text-blue-600'
                : 'border-transparent text-gray-500 hover:text-gray-700'
            }`}
          >
            {tab}
          </button>
        ))}
      </div>

      {/* タブ内容 */}
      <div className="flex-1 overflow-hidden">
        {activeTab === '走行距離履歴' && (
          <MileageHistoryTab
            vehicle={vehicle}
            histories={vehicle ? mileageHistories.filter(m => m.vehicle_id === vehicle.id) : []}
            allHistories={mileageHistories}
            onUpdate={onMileageChange}
          />
        )}
        {activeTab === '修理履歴' && (
          <RepairHistoryTab
            vehicle={vehicle}
            histories={vehicle ? repairHistories.filter(r => r.vehicle_id === vehicle.id) : []}
            allHistories={repairHistories}
            onUpdate={onRepairChange}
          />
        )}
        {activeTab === 'タイヤ交換' && (
          <TireHistoryTab
            vehicle={vehicle}
            histories={vehicle ? tireHistories.filter(t => t.vehicle_id === vehicle.id) : []}
            allHistories={tireHistories}
            onUpdate={onTireChange}
          />
        )}
        {activeTab === '保険料履歴' && (
          <InsuranceHistoryTab
            vehicle={vehicle}
            histories={vehicle ? insuranceHistories.filter(i => i.vehicle_id === vehicle.id) : []}
            allHistories={insuranceHistories}
            onUpdate={onInsuranceChange}
          />
        )}
        {activeTab === '事故履歴' && (
          <AccidentHistoryTab
            vehicle={vehicle}
            histories={vehicle ? accidentHistories.filter(a => a.vehicle_id === vehicle.id) : []}
            allHistories={accidentHistories}
            onUpdate={onAccidentChange}
          />
        )}
        {activeTab === '施設別ガソリン代' && (
          <FuelCostTab
            vehicle={vehicle}
            fuelCosts={fuelCosts}
            vehicles={vehicles}
            mileageHistories={mileageHistories}
            onUpdate={onFuelCostChange}
          />
        )}
      </div>
    </div>
  );
};
