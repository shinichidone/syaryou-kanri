import { useMemo } from 'react';
import {
  BarChart, Bar, LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, PieChart, Pie, Cell
} from 'recharts';
import type { Vehicle, MonthlyMileageHistory, RepairHistory, InsuranceHistory, FacilityFuelCost, ActionTask } from '../../types';
import { formatYen, formatKm, formatMonth, getMonthRange, formatMonthKey } from '../../utils/dateUtils';
import { isExpired, isSoon } from '../../utils/dateUtils';

const COLORS = ['#3b82f6', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6', '#ec4899'];

interface DashboardProps {
  vehicles: Vehicle[];
  mileageHistories: MonthlyMileageHistory[];
  repairHistories: RepairHistory[];
  insuranceHistories: InsuranceHistory[];
  fuelCosts: FacilityFuelCost[];
  tasks: ActionTask[];
}

export const Dashboard = ({ vehicles, mileageHistories, repairHistories, insuranceHistories, fuelCosts, tasks }: DashboardProps) => {
  const now = new Date();
  const currentMonthKey = formatMonthKey(new Date(now.getFullYear(), now.getMonth(), 1).toISOString());
  const last12Months = getMonthRange(12);

  const stats = useMemo(() => {
    const total = vehicles.length;
    const inUse = vehicles.filter(v => v.status === '使用中').length;
    const repairing = vehicles.filter(v => v.status === '修理中').length;
    const inspSoon = vehicles.filter(v => isSoon(v.next_inspection_date, 30)).length;
    const inspExpired = vehicles.filter(v => isExpired(v.next_inspection_date)).length;
    const insSoon = vehicles.filter(v => isSoon(v.insurance_expiry_date, 30)).length;
    const insExpired = vehicles.filter(v => isExpired(v.insurance_expiry_date)).length;

    const mileageMissing = vehicles.filter(v =>
      v.status === '使用中' && !mileageHistories.some(m => m.vehicle_id === v.id && formatMonthKey(m.target_month) === currentMonthKey)
    ).length;

    const facilitiesWithVehicles = [...new Set(vehicles.filter(v => v.status === '使用中').map(v => v.facility))];
    const fuelMissing = facilitiesWithVehicles.filter(f => !fuelCosts.some(fc => fc.facility === f && formatMonthKey(fc.target_month) === currentMonthKey)).length;

    const pendingTasks = tasks.filter(t => t.status !== '対応完了').length;

    const annualRepairs = repairHistories
      .filter(r => new Date(r.repair_date).getFullYear() === now.getFullYear())
      .reduce((sum, r) => sum + r.repair_cost, 0);

    const annualInsurance = insuranceHistories.reduce((sum, i) => sum + i.annual_premium, 0);

    const thisMonthFuel = fuelCosts
      .filter(f => formatMonthKey(f.target_month) === currentMonthKey)
      .reduce((sum, f) => sum + f.fuel_cost, 0);

    const annualFuel = fuelCosts
      .filter(f => new Date(f.target_month).getFullYear() === now.getFullYear())
      .reduce((sum, f) => sum + f.fuel_cost, 0);

    return { total, inUse, repairing, inspSoon, inspExpired, insSoon, insExpired, mileageMissing, fuelMissing, pendingTasks, annualRepairs, annualInsurance, thisMonthFuel, annualFuel };
  }, [vehicles, mileageHistories, fuelCosts, repairHistories, insuranceHistories, tasks, currentMonthKey, now]);

  // 直近12ヶ月の走行距離推移（全車両合計）
  const mileageTrend = last12Months.map(month => {
    const key = formatMonthKey(month);
    const total = mileageHistories
      .filter(m => formatMonthKey(m.target_month) === key && m.monthly_mileage != null)
      .reduce((sum, m) => sum + (m.monthly_mileage ?? 0), 0);
    return { month: formatMonth(month).replace('年', '/').replace('月', ''), total };
  });

  // 施設別月次ガソリン代推移（直近6ヶ月）
  const last6Months = getMonthRange(6);
  const facilities = [...new Set(fuelCosts.map(f => f.facility))];
  const fuelTrend = last6Months.map(month => {
    const key = formatMonthKey(month);
    const row: Record<string, string | number> = { month: formatMonth(month).replace('年', '/').replace('月', '') };
    facilities.forEach(f => {
      const record = fuelCosts.find(fc => fc.facility === f && formatMonthKey(fc.target_month) === key);
      row[f] = record?.fuel_cost ?? 0;
    });
    return row;
  });

  // 車両別修理費ランキング
  const repairRanking = vehicles.map(v => ({
    name: v.vehicle_name,
    total: repairHistories.filter(r => r.vehicle_id === v.id).reduce((sum, r) => sum + r.repair_cost, 0),
  })).filter(r => r.total > 0).sort((a, b) => b.total - a.total).slice(0, 8);

  // 買い替え候補
  const replacementCandidates = vehicles.filter(v =>
    (v.current_mileage != null && v.current_mileage >= 100000) ||
    v.status === '廃車予定' ||
    (v.model_year != null && now.getFullYear() - v.model_year >= 8)
  );

  // 施設別車両台数
  const facilityVehicleCounts = [...new Set(vehicles.map(v => v.facility))].map(f => ({
    name: f.replace('デイサービス喜仙 ', '').replace('訪問看護ステーション', '訪看'),
    count: vehicles.filter(v => v.facility === f).length,
  }));

  // 施設別1kmあたり燃料コスト（直近月）
  const facilityFuelPerKm = facilities.map(f => {
    const latest = fuelCosts.filter(fc => fc.facility === f).sort((a, b) => b.target_month.localeCompare(a.target_month))[0];
    return {
      facility: f.replace('デイサービス喜仙 ', '').replace('訪問看護ステーション', '訪看'),
      perKm: latest?.fuel_cost_per_km ?? 0,
    };
  }).filter(f => f.perKm > 0).sort((a, b) => b.perKm - a.perKm);

  return (
    <div className="flex-1 overflow-y-auto bg-gray-50 p-4 space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-lg font-bold text-gray-900">ダッシュボード</h1>
        <span className="text-xs text-gray-500">{now.getFullYear()}年{now.getMonth() + 1}月</span>
      </div>

      {/* サマリーカード */}
      <div className="grid grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-3">
        <SummaryCard label="全車両" value={stats.total} unit="台" />
        <SummaryCard label="使用中" value={stats.inUse} unit="台" color="green" />
        <SummaryCard label="修理中" value={stats.repairing} unit="台" color={stats.repairing > 0 ? 'amber' : 'gray'} />
        <SummaryCard label="車検30日以内" value={stats.inspSoon + stats.inspExpired} unit="台" color={stats.inspSoon + stats.inspExpired > 0 ? 'red' : 'gray'} />
        <SummaryCard label="保険更新30日以内" value={stats.insSoon + stats.insExpired} unit="台" color={stats.insSoon + stats.insExpired > 0 ? 'red' : 'gray'} />
        <SummaryCard label="走行距離未入力" value={stats.mileageMissing} unit="台" color={stats.mileageMissing > 0 ? 'amber' : 'gray'} />
        <SummaryCard label="ガソリン代未入力" value={stats.fuelMissing} unit="施設" color={stats.fuelMissing > 0 ? 'amber' : 'gray'} />
        <SummaryCard label="未対応タスク" value={stats.pendingTasks} unit="件" color={stats.pendingTasks > 0 ? 'amber' : 'gray'} />
        <SummaryCard label="年間修理費" value={formatYen(stats.annualRepairs)} unit="" />
        <SummaryCard label="年間保険料" value={formatYen(stats.annualInsurance)} unit="" />
        <SummaryCard label="今月ガソリン代" value={formatYen(stats.thisMonthFuel)} unit="" />
        <SummaryCard label="年間ガソリン代" value={formatYen(stats.annualFuel)} unit="" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* 走行距離推移 */}
        <ChartCard title="直近12ヶ月の月間走行距離合計">
          <ResponsiveContainer width="100%" height={220}>
            <LineChart data={mileageTrend}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
              <XAxis dataKey="month" tick={{ fontSize: 10 }} />
              <YAxis tick={{ fontSize: 10 }} />
              <Tooltip formatter={(v) => [`${Number(v).toLocaleString()} km`, '走行距離']} />
              <Line type="monotone" dataKey="total" stroke="#3b82f6" strokeWidth={2} dot={false} />
            </LineChart>
          </ResponsiveContainer>
        </ChartCard>

        {/* ガソリン代推移 */}
        {facilities.length > 0 && (
          <ChartCard title="施設別ガソリン代推移（直近6ヶ月）">
            <ResponsiveContainer width="100%" height={220}>
              <BarChart data={fuelTrend}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                <XAxis dataKey="month" tick={{ fontSize: 10 }} />
                <YAxis tick={{ fontSize: 10 }} tickFormatter={v => `${(v / 1000).toFixed(0)}k`} />
                <Tooltip formatter={(v) => [formatYen(Number(v)), '']} />
                <Legend wrapperStyle={{ fontSize: 10 }} />
                {facilities.map((f, i) => (
                  <Bar key={f} dataKey={f} name={f.replace('デイサービス喜仙 ', '').replace('訪問看護ステーション', '訪看')} fill={COLORS[i % COLORS.length]} />
                ))}
              </BarChart>
            </ResponsiveContainer>
          </ChartCard>
        )}

        {/* 修理費ランキング */}
        {repairRanking.length > 0 && (
          <ChartCard title="車両別修理費ランキング">
            <ResponsiveContainer width="100%" height={220}>
              <BarChart data={repairRanking} layout="vertical">
                <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                <XAxis type="number" tick={{ fontSize: 10 }} tickFormatter={v => `${(v / 1000).toFixed(0)}k`} />
                <YAxis type="category" dataKey="name" tick={{ fontSize: 10 }} width={80} />
                <Tooltip formatter={(v) => [formatYen(Number(v)), '修理費']} />
                <Bar dataKey="total" fill="#ef4444" />
              </BarChart>
            </ResponsiveContainer>
          </ChartCard>
        )}

        {/* 施設別車両台数 */}
        <ChartCard title="施設別車両台数">
          <ResponsiveContainer width="100%" height={220}>
            <PieChart>
              <Pie data={facilityVehicleCounts} dataKey="count" nameKey="name" cx="50%" cy="50%" outerRadius={80} label={({ name, value }) => `${name}: ${value}台`} labelLine={false}>
                {facilityVehicleCounts.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
              </Pie>
              <Tooltip />
            </PieChart>
          </ResponsiveContainer>
        </ChartCard>
      </div>

      {/* 施設別1kmあたり燃料コスト */}
      {facilityFuelPerKm.length > 0 && (
        <ChartCard title="施設別1kmあたり燃料コスト（直近月）">
          <div className="space-y-2">
            {facilityFuelPerKm.map((f, i) => (
              <div key={f.facility} className="flex items-center gap-3">
                <span className="text-xs text-gray-600 w-28 truncate">{f.facility}</span>
                <div className="flex-1 bg-gray-100 rounded-full h-4 overflow-hidden">
                  <div
                    className="h-4 rounded-full flex items-center justify-end pr-2"
                    style={{
                      width: `${Math.min((f.perKm / 50) * 100, 100)}%`,
                      backgroundColor: COLORS[i % COLORS.length],
                    }}
                  >
                    <span className="text-xs text-white font-medium">{f.perKm.toFixed(1)}円/km</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </ChartCard>
      )}

      {/* 買い替え候補 */}
      {replacementCandidates.length > 0 && (
        <div className="bg-white rounded-xl border border-gray-200 p-4">
          <h3 className="text-sm font-semibold text-gray-800 mb-3 flex items-center gap-2">
            <span className="text-amber-500">⚠️</span> 買い替え候補車両
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
            {replacementCandidates.map(v => {
              const reasons = [];
              if (v.current_mileage != null && v.current_mileage >= 100000) reasons.push(`走行${formatKm(v.current_mileage)}`);
              if (v.status === '廃車予定') reasons.push('廃車予定');
              if (v.model_year != null && now.getFullYear() - v.model_year >= 8) reasons.push(`${now.getFullYear() - v.model_year}年経過`);
              const repairTotal = repairHistories.filter(r => r.vehicle_id === v.id).reduce((sum, r) => sum + r.repair_cost, 0);
              if (repairTotal > 200000) reasons.push(`修理費${formatYen(repairTotal)}`);
              return (
                <div key={v.id} className="p-3 bg-amber-50 border border-amber-200 rounded-lg">
                  <div className="font-medium text-sm text-gray-900">{v.vehicle_name}</div>
                  <div className="text-xs text-gray-500">{v.facility}</div>
                  <div className="flex flex-wrap gap-1 mt-1.5">
                    {reasons.map(r => (
                      <span key={r} className="text-xs bg-amber-100 text-amber-800 px-1.5 py-0.5 rounded">{r}</span>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};

const SummaryCard = ({ label, value, unit, color }: { label: string; value: string | number; unit: string; color?: string }) => {
  const colorClass = {
    green: 'text-green-600',
    amber: 'text-amber-600',
    red: 'text-red-600',
    gray: 'text-gray-400',
  }[color ?? ''] ?? 'text-gray-900';

  return (
    <div className="bg-white rounded-xl border border-gray-200 p-3">
      <div className="text-xs text-gray-500 mb-1">{label}</div>
      <div className={`font-bold text-lg leading-none ${colorClass}`}>
        {value}{unit && <span className="text-sm font-normal ml-0.5">{unit}</span>}
      </div>
    </div>
  );
};

const ChartCard = ({ title, children }: { title: string; children: React.ReactNode }) => (
  <div className="bg-white rounded-xl border border-gray-200 p-4">
    <h3 className="text-sm font-semibold text-gray-800 mb-3">{title}</h3>
    {children}
  </div>
);
