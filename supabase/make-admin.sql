-- Run in Supabase SQL Editor AFTER you have registered a normal account on the site.
-- Replace the email, then run. Roles: super_admin | admin | content_manager | order_manager
insert into public.admin_users (user_id, role)
select id, 'super_admin' from auth.users where email = 'you@example.com'
on conflict (user_id) do update set role = excluded.role;
