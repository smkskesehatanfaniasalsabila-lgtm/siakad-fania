-- 1. Soft-delete untuk tabel md_teachers (hindari ON DELETE CASCADE ke absensi)
ALTER TABLE public.md_teachers
  ADD COLUMN IF NOT EXISTS is_active BOOLEAN NOT NULL DEFAULT true,
  ADD COLUMN IF NOT EXISTS deleted_at TIMESTAMPTZ NULL;

-- 2. Kolom tautan ID unik guru pada user_profiles
ALTER TABLE public.user_profiles
  ADD COLUMN IF NOT EXISTS teacher_id UUID NULL REFERENCES public.md_teachers(id) ON DELETE SET NULL;

CREATE INDEX IF NOT EXISTS idx_user_profiles_teacher_id
  ON public.user_profiles(teacher_id);

-- 3. Pastikan index pada attendance_records mendukung upsert cepat
CREATE UNIQUE INDEX IF NOT EXISTS idx_attendance_records_unique
  ON public.attendance_records (student_id, rombel_name, subject_code, attendance_date);
