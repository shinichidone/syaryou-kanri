-- RLSポリシーを anon ロール（未認証）にも対応させる修正
-- Supabase SQL Editor で実行してください

DO $$
DECLARE
  tbl TEXT;
  policy_name TEXT;
BEGIN
  FOR tbl IN SELECT unnest(ARRAY[
    'vehicles','monthly_mileage_histories','repair_histories',
    'tire_histories','insurance_histories','accident_histories',
    'facility_fuel_costs','action_tasks'
  ])
  LOOP
    -- 既存ポリシーを削除して再作成
    policy_name := 'auth_all_' || tbl;
    EXECUTE format('DROP POLICY IF EXISTS %I ON %I;', policy_name, tbl);

    -- anon・authenticated 両方を許可
    EXECUTE format(
      'CREATE POLICY %I ON %I FOR ALL USING (auth.role() IN (''anon'', ''authenticated''));',
      policy_name, tbl
    );
  END LOOP;
END;
$$;
