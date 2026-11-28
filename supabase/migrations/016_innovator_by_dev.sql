-- 016: إدخال نتائج المبتكر من اختصاص المديرية العامة للتطوير والدراسات، ويُعدّ الإدخال اعتماداً (يُحفظ معتمداً مباشرة).
create or replace function save_innovator_result(p jsonb)
returns uuid language plpgsql security definer set search_path = public as $$
declare pr profiles; n nominations; v_year int := (p->>'year')::int; v_half int := (p->>'period')::int; v_rank int := (p->>'rank')::int;
        lead employees; v_people text[]; v_share numeric; v_prize numeric; m jsonb; v_id uuid := nullif(p->>'id','')::uuid;
begin
  select * into pr from me();
  if pr.role <> 'dev' then raise exception 'إدخال نتائج المبتكر واعتمادها من اختصاص المديرية العامة للتطوير والدراسات'; end if;
  if v_half not in (1,2) or v_rank not in (1,2,3) then raise exception 'نصف السنة أو المركز غير صالح'; end if;
  select * into lead from employees where emp_no = trim(p->>'emp_no');
  if not found then raise exception 'الرقم الوظيفي غير مسجل'; end if;
  v_people := array[lead.emp_no];
  v_prize := (select (innovator_prizes ->> v_rank::text)::numeric from year_settings where year = v_year);
  v_share := 0;
  if coalesce((p->>'is_team')::boolean,false) then
    for m in select * from jsonb_array_elements(coalesce(p->'team','[]')) loop
      if not exists (select 1 from employees where emp_no = m->>'emp_no') then raise exception 'عضو فريق غير مسجل: %', m->>'emp_no'; end if;
      v_people := v_people || (m->>'emp_no'); v_share := v_share + coalesce((m->>'share')::numeric,0);
    end loop;
    if v_share > v_prize then raise exception 'مجموع الحصص يتجاوز قيمة المركز'; end if;
  end if;
  if exists (select 1 from nominations o where o.year = v_year and o.track <> 'innovator' and o.people && v_people
             and o.status in ('approved','to_pay','paid','honored')) then
    raise exception 'الموظف معتمد في مسار آخر لهذه السنة';
  end if;
  if v_id is null then
    insert into nominations(year, track, period, division_id, emp_no, emp_name, job_title, status, rank, idea_title, idea_no,
        approved_on, results_doc, is_team, team, people, amount, created_by, submitted_by_name, submitted_at, approved_by, approved_at)
    values (v_year,'innovator',v_half, coalesce(nullif(p->>'division_id','')::uuid, lead.division_id), lead.emp_no, lead.name, lead.title,
        'approved', v_rank, p->>'idea_title', p->>'idea_no', nullif(p->>'approved_on','')::date, p->>'results_doc',
        coalesce((p->>'is_team')::boolean,false), coalesce(p->'team','[]'), v_people, v_prize, pr.id, pr.full_name, now(), pr.full_name, now())
    returning * into n;
  else
    update nominations set emp_no=lead.emp_no, emp_name=lead.name, job_title=lead.title, rank=v_rank, period=v_half,
      division_id = coalesce(nullif(p->>'division_id','')::uuid, lead.division_id), idea_title=p->>'idea_title', idea_no=p->>'idea_no',
      approved_on = nullif(p->>'approved_on','')::date, results_doc = p->>'results_doc',
      is_team = coalesce((p->>'is_team')::boolean,false), team = coalesce(p->'team','[]'), people = v_people, amount = v_prize, updated_at=now()
    where id = v_id and track='innovator' and status in ('review','needs_info','approved') returning * into n;
    if not found then raise exception 'لا يمكن تعديل النتيجة بعد إحالتها للصرف'; end if;
  end if;
  perform _log(n,'save_innovator',null,'إدخال واعتماد النتيجة');
  return n.id;
end $$;
