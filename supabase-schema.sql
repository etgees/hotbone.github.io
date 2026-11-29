-- ==========================================================================
-- 文華哈棒隊 (HotBone) - Supabase 安全資料庫 Migration 腳本
-- 特色：
--   1. 非破壞性建立 / 升級（不再 DROP TABLE 清空正式資料）
--   2. 強化 RLS：禁止匿名撈取會員 Email、禁止前端竄改 role / total_spent / pheromone_level
--   3. 自動依 total_spent 同步計算 pheromone_level，消除資料不同步
--   4. 新增 contact_messages 資料表，讓「發射費洛蒙」與周邊預約表單真正入庫
-- ==========================================================================

-- --------------------------------------------------------------------------
-- 1. 會員資料表 (public.profiles) — 非破壞性建立與補齊欄位
-- --------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.profiles (
  id UUID REFERENCES auth.users(id) ON DELETE CASCADE PRIMARY KEY,
  email TEXT,
  nickname TEXT NOT NULL DEFAULT '熱血球友',
  avatar_url TEXT DEFAULT 'assets/images/logo-emblem.png',
  role TEXT NOT NULL DEFAULT 'fan',
  pheromone_level INT NOT NULL DEFAULT 1,
  total_spent INT NOT NULL DEFAULT 0,
  instagram_handle TEXT,
  favorite_player TEXT DEFAULT 'Angus 隊長',
  bio TEXT DEFAULT '揮灑費洛蒙汗汁，生氣勃勃走出校園！',
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS email TEXT;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS nickname TEXT NOT NULL DEFAULT '熱血球友';
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS avatar_url TEXT DEFAULT 'assets/images/logo-emblem.png';
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS role TEXT NOT NULL DEFAULT 'fan';
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS pheromone_level INT NOT NULL DEFAULT 1;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS total_spent INT NOT NULL DEFAULT 0;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS instagram_handle TEXT;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS favorite_player TEXT DEFAULT 'Angus 隊長';
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS bio TEXT DEFAULT '揮灑費洛蒙汗汁，生氣勃勃走出校園！';
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now());
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now());

-- 確保等級與金額約束
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

-- --------------------------------------------------------------------------
-- 2. 安全 RLS 政策（保護 Email 與敏感欄位）
-- --------------------------------------------------------------------------
DROP POLICY IF EXISTS "Public profiles are viewable by everyone" ON public.profiles;
DROP POLICY IF EXISTS "Users can view their own profile" ON public.profiles;
CREATE POLICY "Users can view their own profile"
ON public.profiles
FOR SELECT
USING (auth.uid() = id);

DROP POLICY IF EXISTS "Users can update their own profile" ON public.profiles;
CREATE POLICY "Users can update their own profile"
ON public.profiles
FOR UPDATE
USING (auth.uid() = id)
WITH CHECK (auth.uid() = id);

DROP POLICY IF EXISTS "Users can insert their own profile" ON public.profiles;
CREATE POLICY "Users can insert their own profile"
ON public.profiles
FOR INSERT
WITH CHECK (
  auth.uid() = id
  AND role = 'fan'
  AND total_spent = 0
  AND pheromone_level = 1
);

-- --------------------------------------------------------------------------
-- 3. 敏感欄位保護與等級自動同步 Trigger
--    一般會員無法透過前端 API 竄改 role / total_spent / pheromone_level / email
--    後台（service_role / SQL Editor）更新 total_spent 時自動同步 pheromone_level
-- --------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.calculate_pheromone_level(spent INT)
RETURNS INT AS $$
BEGIN
  IF COALESCE(spent, 0) >= 5000 THEN RETURN 5;
  ELSIF COALESCE(spent, 0) >= 3000 THEN RETURN 4;
  ELSIF COALESCE(spent, 0) >= 1500 THEN RETURN 3;
  ELSIF COALESCE(spent, 0) >= 500 THEN RETURN 2;
  ELSE RETURN 1;
  END IF;
END;
$$ LANGUAGE plpgsql IMMUTABLE;

CREATE OR REPLACE FUNCTION public.protect_profile_sensitive_columns()
RETURNS TRIGGER AS $$
BEGIN
  -- 僅允許 service_role 或 Postgres 超級使用者修改權限與消費紀錄
  IF COALESCE(auth.role(), '') NOT IN ('service_role', '') THEN
    NEW.role := OLD.role;
    NEW.total_spent := OLD.total_spent;
    NEW.email := OLD.email;
  END IF;

  -- 無論由誰更新，等級一律依 total_spent 自動計算，避免不同步
  NEW.pheromone_level := public.calculate_pheromone_level(NEW.total_spent);
  NEW.updated_at := timezone('utc'::text, now());
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS on_profile_before_update ON public.profiles;
CREATE TRIGGER on_profile_before_update
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.protect_profile_sensitive_columns();

-- --------------------------------------------------------------------------
-- 4. 註冊自動同步 Trigger
-- --------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.profiles (
    id,
    email,
    nickname,
    avatar_url,
    role,
    pheromone_level,
    total_spent
  )
  VALUES (
    NEW.id,
    NEW.email,
    COALESCE(NEW.raw_user_meta_data->>'full_name', split_part(NEW.email, '@', 1), '哈棒球友'),
    COALESCE(NEW.raw_user_meta_data->>'avatar_url', 'assets/images/logo-emblem.png'),
    'fan',
    1,
    0
  )
  ON CONFLICT (id) DO NOTHING;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- --------------------------------------------------------------------------
-- 5. 「發射費洛蒙」聯絡與周邊預約表單資料表 (public.contact_messages)
-- --------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.contact_messages (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  sender_name TEXT NOT NULL,
  contact_info TEXT NOT NULL,
  category TEXT NOT NULL DEFAULT 'chat',
  message TEXT,
  source_page TEXT DEFAULT 'meet_the_team.html',
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

ALTER TABLE public.contact_messages ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Anyone can submit contact messages" ON public.contact_messages;
CREATE POLICY "Anyone can submit contact messages"
ON public.contact_messages
FOR INSERT
WITH CHECK (
  char_length(trim(sender_name)) > 0
  AND char_length(trim(sender_name)) <= 100
  AND char_length(trim(contact_info)) > 0
  AND char_length(trim(contact_info)) <= 200
  AND (message IS NULL OR char_length(message) <= 2000)
);

-- 僅限管理員（profiles.role = 'admin'）可讀取聯絡訊息，避免個資外洩
DROP POLICY IF EXISTS "Admins can read contact messages" ON public.contact_messages;
CREATE POLICY "Admins can read contact messages"
ON public.contact_messages
FOR SELECT
USING (
  EXISTS (
    SELECT 1 FROM public.profiles p
    WHERE p.id = auth.uid() AND p.role = 'admin'
  )
);
