-- NamBuyer notification emails (offers, messages, listing approvals, saved searches, ...)
--
-- Replaces email_notification() from migration-trust-growth.sql with a plain, branded email
-- that matches the auth emails in supabase/email-templates/ (logo, greeting, short message,
-- one button, sign-off). Sent through Resend as NamBuyer <info@nambuyer.com>.
-- Users who switch emails off under My account get nothing.
--
-- Emails only go out once the Resend key is stored in Vault (run once, in the SQL editor,
-- with your real key — never commit the key):
--   select vault.create_secret('re_xxx', 'resend_api_key');
-- Optional overrides (defaults shown):
--   select vault.create_secret('NamBuyer <info@nambuyer.com>', 'email_from');
--   select vault.create_secret('https://www.nambuyer.com', 'site_url');

create or replace function email_notification()
returns trigger
language plpgsql
security definer set search_path = public, extensions
as $$
declare
  api_key text;
  from_addr text;
  site text;
  addr text;
  first_name text;
  wants boolean;
  v_url text;
  v_button text;
  v_font text := '-apple-system,BlinkMacSystemFont,Segoe UI,Roboto,Helvetica,Arial,sans-serif';
  v_p text;
  v_html text;
  v_text text;
begin
  select decrypted_secret into api_key from vault.decrypted_secrets where name = 'resend_api_key';
  if api_key is null then return new; end if;

  select u.email, p.email_notifications, split_part(nullif(trim(p.full_name), ''), ' ', 1)
    into addr, wants, first_name
  from auth.users u join profiles p on p.id = u.id
  where u.id = new.user_id;
  if addr is null or not coalesce(wants, true) then return new; end if;

  select decrypted_secret into from_addr from vault.decrypted_secrets where name = 'email_from';
  select decrypted_secret into site from vault.decrypted_secrets where name = 'site_url';
  from_addr := coalesce(from_addr, 'NamBuyer <info@nambuyer.com>');
  site := rtrim(coalesce(site, 'https://www.nambuyer.com'), '/');
  v_url := site || coalesce(new.link, '/notifications');

  v_button := case new.kind
    when 'offer'            then 'View the offer'
    when 'offer_accepted'   then 'Message the seller'
    when 'offer_declined'   then 'See the car'
    when 'message'          then 'Read and reply'
    when 'listing_approved' then 'View your listing'
    when 'listing_rejected' then 'Update your listing'
    when 'saved_search'     then 'View the car'
    when 'papers'           then 'Open your listing'
    when 'boost'            then 'View your listing'
    when 'verification'     then 'Open my account'
    when 'listing_pending'  then 'Review listing'
    when 'report'           then 'Review report'
    when 'payment'          then 'Check payment'
    when 'verification_request' then 'Review request'
    else 'Open NamBuyer'
  end;

  -- Paragraph style shared by greeting, body and sign-off
  v_p := '<p style="margin:0 0 16px;font-family:' || v_font || ';font-size:15px;line-height:24px;color:#3a3f3c;">';

  v_html :=
    '<!DOCTYPE html><html lang="en"><head><meta charset="utf-8">' ||
    '<meta name="viewport" content="width=device-width,initial-scale=1">' ||
    '<meta name="color-scheme" content="light"><meta name="supported-color-schemes" content="light">' ||
    '<title>' || html_escape(new.title) || '</title></head>' ||
    '<body style="margin:0;padding:0;background-color:#ffffff;">' ||
    '<div style="display:none;max-height:0;overflow:hidden;opacity:0;">' || html_escape(coalesce(new.body, '')) || '</div>' ||
    '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" bgcolor="#ffffff">' ||
    '<tr><td align="center" style="padding:28px 20px;">' ||
    '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:520px;">' ||

    '<tr><td style="padding:0 0 28px;"><a href="' || html_escape(site) || '" target="_blank">' ||
    '<img src="' || html_escape(site) || '/logo.png" width="120" alt="NamBuyer" style="display:block;width:120px;height:auto;border:0;"></a></td></tr>' ||

    '<tr><td>' ||
    v_p || 'Hi ' || html_escape(coalesce(first_name, 'there')) || ',</p>' ||
    '<p style="margin:0 0 12px;font-family:' || v_font || ';font-size:17px;line-height:25px;font-weight:600;color:#1c1f1d;">' ||
      html_escape(new.title) || '</p>' ||
    case when coalesce(new.body, '') <> '' then v_p || html_escape(new.body) || '</p>' else '' end ||
    '<table role="presentation" cellpadding="0" cellspacing="0" border="0" style="margin:8px 0 14px;"><tr>' ||
    '<td bgcolor="#35770b" style="border-radius:6px;"><a href="' || html_escape(v_url) || '" target="_blank" ' ||
    'style="display:inline-block;padding:12px 22px;font-family:' || v_font || ';font-size:15px;font-weight:600;color:#ffffff;text-decoration:none;border-radius:6px;">' ||
    html_escape(v_button) || '</a></td></tr></table>' ||
    '<p style="margin:0 0 24px;font-family:' || v_font || ';font-size:13px;line-height:20px;color:#80867f;">' ||
    'Button not working? Open this link:<br><a href="' || html_escape(v_url) || '" style="color:#35770b;word-break:break-all;">' ||
    html_escape(v_url) || '</a></p>' ||
    '<p style="margin:0;font-family:' || v_font || ';font-size:15px;line-height:24px;color:#3a3f3c;">Thanks,<br>The NamBuyer team</p>' ||
    '</td></tr>' ||

    '<tr><td style="padding:32px 0 0;">' ||
    '<p style="margin:0;padding-top:16px;border-top:1px solid #ececec;font-family:' || v_font || ';font-size:12px;line-height:19px;color:#80867f;">' ||
    'You''re getting this because you have a NamBuyer account. ' ||
    '<a href="' || html_escape(site) || '/account?tab=profile" style="color:#80867f;">Turn off email alerts</a><br>' ||
    'NamBuyer &middot; Namibia &middot; <a href="mailto:info@nambuyer.com" style="color:#80867f;">info@nambuyer.com</a></p>' ||
    '</td></tr>' ||

    '</table></td></tr></table></body></html>';

  -- Plain-text version (helps deliverability and shows in simple mail apps)
  v_text :=
    'Hi ' || coalesce(first_name, 'there') || ',' || chr(10) || chr(10) ||
    new.title || chr(10) || chr(10) ||
    coalesce(nullif(new.body, '') || chr(10) || chr(10), '') ||
    v_button || ': ' || v_url || chr(10) || chr(10) ||
    'Thanks,' || chr(10) || 'The NamBuyer team' || chr(10) || chr(10) ||
    'Turn off email alerts: ' || site || '/account?tab=profile';

  perform net.http_post(
    url := 'https://api.resend.com/emails',
    headers := jsonb_build_object('Authorization', 'Bearer ' || api_key, 'Content-Type', 'application/json'),
    body := jsonb_build_object(
      'from', from_addr,
      'to', jsonb_build_array(addr),
      'subject', new.title,
      'html', v_html,
      'text', v_text
    )
  );
  update notifications set emailed_at = now() where id = new.id;
  return new;
exception when others then
  -- Never block the action that caused the notification
  return new;
end;
$$;
