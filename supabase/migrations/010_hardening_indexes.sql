-- 010: تحصين وأداء.
-- أُعيد تدوين هذا الملف من الأوامر التي نُفّذت مباشرة على القاعدة، وتحقّقنا من وجود أثرها فيها (الدالة والمشغّل والفهارس).
-- آمن للتكرار.

-- منع منح صفة المشرف الأعلى من الواجهة: لا يمنحها إلا مدير القاعدة بأمر SQL مباشر.
create or replace function _guard_super() returns trigger language plpgsql set search_path = public as $$
begin
  if current_user in ('authenticated','anon') then
    if tg_op = 'INSERT' and new.is_super then raise exception 'غير مصرح'; end if;
    if tg_op = 'UPDATE' and new.is_super is distinct from old.is_super then raise exception 'غير مصرح'; end if;
  end if;
  return new;
end $$;

create or replace trigger guard_super before insert or update on profiles
  for each row execute function _guard_super();

-- فهارس الأداء
create index if not exists attachments_nomination_idx on attachments (nomination_id);
create index if not exists events_nomination_idx on nomination_events (nomination_id);
create index if not exists nominations_emp_idx on nominations (emp_no);
create index if not exists divisions_parent_idx on divisions (parent_id);
create index if not exists access_requests_division_idx on access_requests (division_id);
