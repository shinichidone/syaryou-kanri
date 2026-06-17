-- anon・authenticated ロールにテーブルアクセス権を付与
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE
  vehicles,
  monthly_mileage_histories,
  repair_histories,
  tire_histories,
  insurance_histories,
  accident_histories,
  facility_fuel_costs,
  action_tasks
TO anon, authenticated;
