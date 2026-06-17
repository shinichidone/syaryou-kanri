-- 社用車管理システム Supabaseマイグレーション
-- 実行前に Supabase ダッシュボード > SQL Editor にペーストして実行してください

-- 1. vehicles（車両マスタ）
CREATE TABLE IF NOT EXISTS vehicles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  vehicle_name TEXT NOT NULL,
  car_model TEXT,
  license_plate TEXT,
  facility TEXT NOT NULL,
  usage_purpose TEXT,
  capacity INTEGER,
  parking_location TEXT,
  manager_name TEXT,
  model_year INTEGER,
  purchase_date DATE,
  purchase_price NUMERIC,
  ownership_type TEXT,
  current_mileage NUMERIC,
  last_inspection_date DATE,
  next_inspection_date DATE,
  insurance_company TEXT,
  insurance_expiry_date DATE,
  status TEXT NOT NULL DEFAULT '使用中' CHECK (status IN ('使用中','修理中','使用停止','廃車予定','売却済み')),
  disposal_date DATE,
  notes TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 2. monthly_mileage_histories（月次走行距離履歴）
CREATE TABLE IF NOT EXISTS monthly_mileage_histories (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  vehicle_id UUID NOT NULL REFERENCES vehicles(id) ON DELETE CASCADE,
  target_month DATE NOT NULL,
  odometer_reading NUMERIC NOT NULL,
  previous_odometer_reading NUMERIC,
  monthly_mileage NUMERIC,
  meter_image_url TEXT,
  input_date DATE,
  input_user TEXT,
  notes TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(vehicle_id, target_month)
);

-- 3. repair_histories（修理履歴）
CREATE TABLE IF NOT EXISTS repair_histories (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  vehicle_id UUID NOT NULL REFERENCES vehicles(id) ON DELETE CASCADE,
  repair_date DATE NOT NULL,
  repair_detail TEXT NOT NULL,
  repair_cost NUMERIC NOT NULL DEFAULT 0,
  vendor_name TEXT,
  estimate_image_url TEXT,
  invoice_image_url TEXT,
  receipt_image_url TEXT,
  notes TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 4. tire_histories（タイヤ交換履歴）
CREATE TABLE IF NOT EXISTS tire_histories (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  vehicle_id UUID NOT NULL REFERENCES vehicles(id) ON DELETE CASCADE,
  exchange_date DATE NOT NULL,
  exchange_detail TEXT NOT NULL CHECK (exchange_detail IN ('夏タイヤ交換','冬タイヤ交換','タイヤローテーション','パンク修理','その他')),
  cost NUMERIC,
  vendor_name TEXT,
  document_image_url TEXT,
  notes TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 5. insurance_histories（保険料履歴）
CREATE TABLE IF NOT EXISTS insurance_histories (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  vehicle_id UUID NOT NULL REFERENCES vehicles(id) ON DELETE CASCADE,
  insurance_company TEXT NOT NULL,
  insurance_start_date DATE NOT NULL,
  insurance_expiry_date DATE NOT NULL,
  annual_premium NUMERIC NOT NULL DEFAULT 0,
  coverage_memo TEXT,
  insurance_document_url TEXT,
  notes TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 6. accident_histories（事故履歴）
CREATE TABLE IF NOT EXISTS accident_histories (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  vehicle_id UUID NOT NULL REFERENCES vehicles(id) ON DELETE CASCADE,
  accident_date DATE NOT NULL,
  accident_detail TEXT NOT NULL,
  location TEXT,
  driver_name TEXT,
  has_counterparty BOOLEAN DEFAULT FALSE,
  has_repair BOOLEAN DEFAULT FALSE,
  repair_cost NUMERIC,
  used_insurance BOOLEAN DEFAULT FALSE,
  accident_image_url TEXT,
  notes TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 7. facility_fuel_costs（施設別月次ガソリン代）
CREATE TABLE IF NOT EXISTS facility_fuel_costs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  target_month DATE NOT NULL,
  facility TEXT NOT NULL,
  fuel_cost NUMERIC NOT NULL DEFAULT 0,
  facility_monthly_mileage NUMERIC,
  fuel_cost_per_km NUMERIC,
  receipt_image_url TEXT,
  input_date DATE,
  input_user TEXT,
  notes TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(facility, target_month)
);

-- 8. action_tasks（対応タスク）
CREATE TABLE IF NOT EXISTS action_tasks (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  vehicle_id UUID REFERENCES vehicles(id) ON DELETE SET NULL,
  facility TEXT,
  task_type TEXT NOT NULL CHECK (task_type IN ('車検','保険更新','修理','タイヤ交換','走行距離更新','ガソリン代入力','事故対応','その他')),
  task_title TEXT NOT NULL,
  due_date DATE,
  status TEXT NOT NULL DEFAULT '未対応' CHECK (status IN ('未対応','確認中','予約済み','対応完了','保留')),
  assigned_to TEXT,
  notes TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- インデックス
CREATE INDEX IF NOT EXISTS idx_mileage_vehicle_month ON monthly_mileage_histories(vehicle_id, target_month);
CREATE INDEX IF NOT EXISTS idx_repair_vehicle ON repair_histories(vehicle_id);
CREATE INDEX IF NOT EXISTS idx_tire_vehicle ON tire_histories(vehicle_id);
CREATE INDEX IF NOT EXISTS idx_insurance_vehicle ON insurance_histories(vehicle_id);
CREATE INDEX IF NOT EXISTS idx_accident_vehicle ON accident_histories(vehicle_id);
CREATE INDEX IF NOT EXISTS idx_fuel_facility_month ON facility_fuel_costs(facility, target_month);
CREATE INDEX IF NOT EXISTS idx_tasks_status ON action_tasks(status);

-- updated_at 自動更新トリガー
CREATE OR REPLACE FUNCTION update_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DO $$
DECLARE
  tbl TEXT;
BEGIN
  FOR tbl IN SELECT unnest(ARRAY[
    'vehicles','monthly_mileage_histories','repair_histories',
    'tire_histories','insurance_histories','accident_histories',
    'facility_fuel_costs','action_tasks'
  ])
  LOOP
    EXECUTE format('
      CREATE OR REPLACE TRIGGER trg_%s_updated_at
      BEFORE UPDATE ON %s
      FOR EACH ROW EXECUTE FUNCTION update_updated_at();
    ', tbl, tbl);
  END LOOP;
END;
$$;

-- Row Level Security（基本設定）
ALTER TABLE vehicles ENABLE ROW LEVEL SECURITY;
ALTER TABLE monthly_mileage_histories ENABLE ROW LEVEL SECURITY;
ALTER TABLE repair_histories ENABLE ROW LEVEL SECURITY;
ALTER TABLE tire_histories ENABLE ROW LEVEL SECURITY;
ALTER TABLE insurance_histories ENABLE ROW LEVEL SECURITY;
ALTER TABLE accident_histories ENABLE ROW LEVEL SECURITY;
ALTER TABLE facility_fuel_costs ENABLE ROW LEVEL SECURITY;
ALTER TABLE action_tasks ENABLE ROW LEVEL SECURITY;

-- 認証済みユーザーは全データを読み書き可能（初期設定。必要に応じてロール別に制限してください）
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
    policy_name := 'auth_all_' || tbl;
    IF NOT EXISTS (
      SELECT 1 FROM pg_policies
      WHERE tablename = tbl AND policyname = policy_name
    ) THEN
      EXECUTE format(
        'CREATE POLICY %I ON %I FOR ALL USING (auth.role() = ''authenticated'');',
        policy_name, tbl
      );
    END IF;
  END LOOP;
END;
$$;
