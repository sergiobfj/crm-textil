set local role authenticated;
set local request.jwt.claim.sub = '00000000-0000-0000-0000-000000000011';
insert into parties(organization_id,name,is_customer,document)
values ('00000000-0000-0000-0000-000000000001','A',true,'00000000001');

set local request.jwt.claim.sub = '00000000-0000-0000-0000-000000000022';
do $$
declare
    a uuid := '00000000-0000-0000-0000-000000000001';
    b uuid := '00000000-0000-0000-0000-000000000002';
begin
    if exists(select from parties) then raise exception 'cross read'; end if;
    update parties set name='X' where organization_id=a;
    if found then raise exception 'cross update'; end if;
    delete from parties where organization_id=a;
    if found then raise exception 'cross delete'; end if;
    begin
        insert into parties(organization_id,name,is_supplier) values (a,'X',true);
        raise exception 'cross insert';
    exception when insufficient_privilege then null; end;
    insert into parties(organization_id,name,is_supplier,document)
        values (b,'B',true,'00000000001'),(b,'C',true,null),(b,'D',true,null);
    begin
        update parties set organization_id=a;
        raise exception 'transfer';
    exception when insufficient_privilege then null; end;
    begin
        update profiles set organization_id=a;
        raise exception 'profile escalation';
    exception when insufficient_privilege then null; end;
    begin
        update parties set credit_limit=-0.001;
        raise exception 'negative credit';
    exception when check_violation then null; end;
    begin
        update parties set document='00000000001' where name='C';
        raise exception 'duplicate';
    exception when unique_violation then null; end;
    update parties set is_customer=true where name='B';
    if not found then raise exception 'own update'; end if;
    delete from parties where document is null;
    if (select count(*) from parties) <> 1 then raise exception 'own delete'; end if;
end;
$$;
set local request.jwt.claim.sub = '00000000-0000-0000-0000-000000000033';
do $$
begin
    if exists(select from parties) then raise exception 'unknown role'; end if;
end;
$$;
set local role anon;
do $$
begin
    if exists(select id from parties) then raise exception 'anon read'; end if;
end;
$$;
rollback;
