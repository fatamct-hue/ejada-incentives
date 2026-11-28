-- 014: حذف «دائرة خدمة المراجعين» (لا بيانات حقيقية عليها)، وتعديل مسمى «مكتب الوزير» إلى «مكتب معالي الوزير».
-- آمن للتكرار: لا يحذف الدائرة إن كانت مرتبطة بترشيحات أو موظفين حقيقيين أو مستخدمين أو طلبات.
delete from nomination_events where nomination_id in (select n.id from nominations n join divisions d on d.id = n.division_id where d.name = 'دائرة خدمة المراجعين' and n.is_demo);
delete from nominations where is_demo and division_id in (select id from divisions where name = 'دائرة خدمة المراجعين');
delete from employees where is_demo and division_id in (select id from divisions where name = 'دائرة خدمة المراجعين');
delete from division_years where division_id in (select d.id from divisions d where d.name = 'دائرة خدمة المراجعين'
  and not exists (select 1 from nominations n where n.division_id = d.id) and not exists (select 1 from employees e where e.division_id = d.id)
  and not exists (select 1 from profiles p where p.division_id = d.id) and not exists (select 1 from access_requests a where a.division_id = d.id));
delete from divisions d where d.name = 'دائرة خدمة المراجعين'
  and not exists (select 1 from nominations n where n.division_id = d.id) and not exists (select 1 from employees e where e.division_id = d.id)
  and not exists (select 1 from profiles p where p.division_id = d.id) and not exists (select 1 from access_requests a where a.division_id = d.id);
update divisions set name = 'مكتب معالي الوزير' where name = 'مكتب الوزير';
