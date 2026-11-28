-- إضافة بيانات تجريبية للعرض: الأرباع الثالث والرابع، ومزيد من المكرَّمين في كل المسارات.
-- تُشغَّل بعد load_demo.sql. كل السجلات موسومة is_demo، ويحذفها unload_demo.sql. الأسماء مختلقة.
do $$
declare
  firsts text[] := array['سالم','خالد','ناصر','سعيد','حمد','يوسف','محمد','عبدالله','أحمد','علي','راشد','سلطان','مريم','فاطمة','أمل','هدى','ليلى','زينب','سلمى','نورة','آمنة','بدرية'];
  fathers text[] := array['علي','سالم','حمد','ناصر','سعيد','خلفان','راشد','سلطان','محمد','خميس'];
  families text[] := array['الحارثي','البلوشي','الرواحي','السعدي','الكندي','المعمري','الهنائي','الشكيلي','العامري','البوسعيدي','المقبالي','الريامي','الفارسي','الجابري'];
  titles text[] := array['أخصائي خدمات','مشرف قسم','أخصائي أول','فني','أخصائي','مساعد إداري'];
  ini_titles text[] := array['أتمتة طلبات الفحص','دليل الإجراءات المبسط','لوحة متابعة الأداء','تبسيط نموذج الطلبات','تحسين زمن الاستجابة','الأرشفة الرقمية للملفات','مركز الاستفسارات الموحد','قالب التقارير الشهرية','تنظيم المواعيد إلكترونياً','خفض زمن الدورة المستندية','قاعدة المعرفة الداخلية','تبسيط إجراءات الاستلام','نظام تتبع الملاحظات','مبادرة الشباك الواحد','حملة توعية بالخدمات'];
  ideas text[] := array['مساعد ذكي للإجابة عن استفسارات المراجعين','خريطة تفاعلية لحالة المخططات','أتمتة مراجعة اشتراطات البناء'];
begin
  delete from nominations where is_demo and emp_no ~ '^D2';
  delete from employees where is_demo and emp_no ~ '^D2';

  -- موظفون إضافيون: 4 لكل تقسيم (D2001...)
  insert into employees (emp_no, name, title, division_id, is_demo)
  select 'D' || (2000 + s), firsts[1 + (s * 5) % 22] || case when 1 + (s * 5) % 22 > 12 then ' بنت ' else ' بن ' end || fathers[1 + (s * 7) % 10] || ' ' || families[1 + (s * 3) % 14],
         titles[1 + s % 6], did, true
  from (select d.id did, (row_number() over (order by d.name, k))::int s from divisions d cross join generate_series(1, 4) k where d.active) x;

  create temp table if not exists _e2 (emp_no text, name text, title text, division_id uuid, k int);
  delete from _e2;
  insert into _e2 select e.emp_no, e.name, e.title, e.division_id, (row_number() over (partition by e.division_id order by e.emp_no))::int + 6 from employees e where e.is_demo and e.emp_no ~ '^D2';
  create temp table if not exists _sv2 (id uuid, name text, sr int);
  delete from _sv2;
  insert into _sv2 select id, name, (row_number() over (order by name))::int from divisions where active and is_service;
  create temp table if not exists _bd2 (id uuid, name text, ir int);
  delete from _bd2;
  insert into _bd2 select id, name, (row_number() over (order by name))::int from divisions where active and not counted_in_parent;
  create temp table if not exists _sc2 (emp_no text, track text, scores jsonb, total int);
  delete from _sc2;
  insert into _sc2
    select e.emp_no, t.track, jsonb_object_agg(c.id::text, v.v), sum(v.v)::int
    from _e2 e cross join (values ('service'), ('initiator')) t(track)
    join criteria c on c.track = t.track::track_kind and c.active
    cross join lateral (select greatest(1, round(c.max_score * (0.62 + (abs(hashtext(e.emp_no || c.id::text)) % 36) / 100.0)))::int v) v
    group by e.emp_no, t.track;

  create temp table if not exists _plan2 (track track_kind, period int, division_id uuid, k int, status nom_status, amount numeric, title text, rk int, idea text, ideano text, why text);
  delete from _plan2;
  -- خدمة المستفيدين: الربع الثالث (k=7) والرابع (k=8)
  insert into _plan2 (track, period, division_id, k, status)
    select 'service'::track_kind, 3, id, 7, (case when sr <= 8 then 'honored' when sr <= 11 then 'to_pay' when sr <= 13 then 'approved' else 'review' end)::nom_status from _sv2;
  insert into _plan2 (track, period, division_id, k, status, why)
    select 'service'::track_kind, 4, id, 8, (case when sr <= 6 then 'review' when sr <= 9 then 'approved' else 'needs_info' end)::nom_status,
           case when sr > 9 then 'يرجى إرفاق شاهد يدعم المسوغات' end from _sv2 where sr <= 10;
  -- المبادر: الربع الثالث (k=9) والرابع (k=10)
  insert into _plan2 (track, period, division_id, k, status, amount, title)
    select 'initiator'::track_kind, 3, id, 9, (case when ir <= 5 then 'honored' when ir <= 9 then 'to_pay' when ir <= 12 then 'approved' else 'review' end)::nom_status,
           100 + (abs(hashtext(name)) % 11) * 10, ini_titles[ir] from _bd2;
  insert into _plan2 (track, period, division_id, k, status, amount, title)
    select 'initiator'::track_kind, 4, id, 10, (case when ir <= 4 then 'review' else 'approved' end)::nom_status,
           80 + (abs(hashtext(name || 'q4')) % 12) * 10, ini_titles[1 + (ir + 4) % 15] from _bd2 where ir <= 7;
  -- المبتكر: النصف الثاني (k=7)، ثلاثة مراكز
  insert into _plan2 (track, period, division_id, k, status, rk, idea, ideano)
    select 'innovator'::track_kind, 2, b.id, 7, v.st::nom_status, v.rk, ideas[v.rk], 'NB-2' || v.rk || '0'
    from (values (2, 1, 'approved'), (5, 2, 'review'), (8, 3, 'review')) v(ir, rk, st) join _bd2 b on b.ir = v.ir;

  insert into nominations (year, track, period, division_id, emp_no, emp_name, job_title, direct_manager, status, scores, total, justification, initiative_title, initiative_date, beneficiaries, amount,
      rank, idea_title, idea_no, approved_on, is_team, team, people, submitted_by_name, submitted_at, approved_by, approved_at, fin_by, fin_at, paid_on, honored_on, needs_info_reason, is_demo, created_at, updated_at)
  select 2026, p.track, p.period, p.division_id, e.emp_no, e.name, e.title, 'مدير الدائرة', p.status,
    case when p.track = 'innovator' then '{}'::jsonb else coalesce(sc.scores, '{}'::jsonb) end,
    case when p.track = 'innovator' then 0 else coalesce(sc.total, 0) end,
    case p.track when 'service' then 'تميّز في إنجاز المعاملات بدقة وسرعة، ونال إشادة المستفيدين خلال الربع.'
                 when 'initiator' then 'بادر بتنفيذ عمل خارج مهامه المعتادة، فحقق أثراً ملموساً في جودة العمل وتقليل الوقت.'
                 else 'فكرة معتمدة نتائجها في منصة «نبتكر»، تحسّن الأداء وتخفّض التكلفة.' end,
    p.title, case when p.track = 'initiator' then b.base - 40 end,
    case when p.track = 'initiator' then 'فريق العمل والمستفيدون من الخدمة' end,
    case when p.track = 'innovator' then (select (innovator_prizes ->> p.rk::text)::numeric from year_settings where year = 2026)
         when p.track = 'service' then (select service_award from year_settings where year = 2026) else p.amount end,
    p.rk, p.idea, p.ideano, case when p.track = 'innovator' then b.base - 10 end, false, '[]'::jsonb, array[e.emp_no],
    case when p.track = 'innovator' then 'فريق الإجادة المؤسسية' else 'مدير عام (تجريبي)' end, b.base::timestamptz,
    case when p.status in ('approved','to_pay','honored') then case when p.track = 'initiator' then 'جهة اعتماد المبادر والصرف' else 'جهة اعتماد خدمة المستفيدين والمبتكر' end end,
    case when p.status in ('approved','to_pay','honored') then (b.base + 4)::timestamptz end,
    case when p.track = 'initiator' and p.status in ('approved','to_pay','honored') then 'جهة اعتماد المبادر والصرف' end,
    case when p.track = 'initiator' and p.status in ('approved','to_pay','honored') then (b.base + 4)::timestamptz end,
    case when p.status in ('to_pay','honored') then b.base + 9 end,
    case when p.status = 'honored' then b.base + 17 end,
    p.why, true, b.base::timestamptz, b.base::timestamptz
  from _plan2 p
  join _e2 e on e.division_id = p.division_id and e.k = p.k
  left join _sc2 sc on sc.emp_no = e.emp_no and sc.track = p.track::text
  cross join lateral (select (case p.period when 3 then date '2026-10-04' when 4 then date '2026-11-12' else date '2026-10-20' end) + (abs(hashtext(e.emp_no)) % 6) as base) b;

  -- ترقية بعض ترشيحات الربع الثاني والمبتكر (النصف الأول) لتظهر كل الحالات
  update nominations n set status = (case when s.sr <= 6 then 'honored' when s.sr <= 9 then 'to_pay' else 'approved' end)::nom_status,
      approved_by = 'جهة اعتماد خدمة المستفيدين والمبتكر', approved_at = n.submitted_at + interval '4 days',
      paid_on = case when s.sr <= 9 then (n.submitted_at + interval '9 days')::date end,
      honored_on = case when s.sr <= 6 then (n.submitted_at + interval '17 days')::date end, updated_at = now()
    from _sv2 s where n.is_demo and n.track = 'service' and n.period = 2 and n.division_id = s.id and n.status = 'review' and s.sr <= 11;
  update nominations n set status = (case when b.ir <= 3 then 'honored' when b.ir <= 6 then 'to_pay' else 'approved' end)::nom_status,
      approved_by = 'جهة اعتماد المبادر والصرف', approved_at = n.submitted_at + interval '4 days', fin_by = 'جهة اعتماد المبادر والصرف', fin_at = n.submitted_at + interval '4 days',
      paid_on = case when b.ir <= 6 then (n.submitted_at + interval '9 days')::date end,
      honored_on = case when b.ir <= 3 then (n.submitted_at + interval '17 days')::date end, updated_at = now()
    from _bd2 b where n.is_demo and n.track = 'initiator' and n.period = 2 and n.division_id = b.id and n.status = 'review' and b.ir <= 9;
  update nominations set status = (case rank when 1 then 'honored' when 2 then 'to_pay' else 'approved' end)::nom_status,
      paid_on = case when rank <= 2 then date '2026-06-20' end, honored_on = case when rank = 1 then date '2026-06-30' end, updated_at = now()
    where is_demo and track = 'innovator' and period = 1;

  -- تنظيف حالات قديمة في السجل (استلام/مدفوع) وإكمال السجل للمضاف حديثاً
  update nomination_events set to_status = 'review' where to_status = 'sent';
  update nomination_events set from_status = 'review' where from_status = 'sent';
  delete from nomination_events where action in ('receive', 'pay');
  update nomination_events set to_status = 'to_pay' where to_status = 'paid';
  update nomination_events set from_status = 'to_pay' where from_status = 'paid';
  insert into nomination_events (nomination_id, actor_name, actor_role, action, from_status, to_status, at)
  select n.id, s.who, s.rl::user_role, s.act, s.f::nom_status, s.t::nom_status, coalesce(n.submitted_at, n.created_at) + s.dly
  from nominations n
  cross join lateral (values
    ('submit', 'مدير عام (تجريبي)', 'dg', 'draft', 'review', interval '0', n.status <> 'draft' and n.track <> 'innovator'),
    ('approve', case when n.track = 'initiator' then 'جهة اعتماد المبادر والصرف' else 'جهة اعتماد خدمة المستفيدين والمبتكر' end, case when n.track = 'initiator' then 'admin_fin' else 'dev' end, 'review', 'approved', interval '4 days', n.status in ('approved','to_pay','honored')),
    ('to_pay', 'جهة اعتماد المبادر والصرف', 'admin_fin', 'approved', 'to_pay', interval '9 days', n.status in ('to_pay','honored')),
    ('honor', 'جهة اعتماد المبادر والصرف', 'admin_fin', 'to_pay', 'honored', interval '17 days', n.status = 'honored')
  ) s (act, who, rl, f, t, dly, ok)
  where n.is_demo and s.ok and not exists (select 1 from nomination_events ev where ev.nomination_id = n.id and ev.action = s.act);

  update cycles set is_open = true where year = 2026 and ((track in ('service','initiator') and period <= 4) or (track = 'innovator'));
end $$;
