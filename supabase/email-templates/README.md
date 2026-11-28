# NamBuyer auth email templates

Supabase Auth emails (sent through Resend as NamBuyer <info@nambuyer.com>).
Supabase dashboard → Authentication → Emails → Templates: set the Subject and paste the HTML.

| Supabase template | Subject | File |
|---|---|---|
| Confirm signup | Confirm your NamBuyer account | [confirm-signup.html](confirm-signup.html) |
| Reset password | Reset your NamBuyer password | [reset-password.html](reset-password.html) |
| Magic link | Your NamBuyer sign-in link | [magic-link.html](magic-link.html) |
| Change email address | Confirm your new email address | [change-email.html](change-email.html) |
| Invite user | You've been invited to NamBuyer | [invite.html](invite.html) |
| Reauthentication | Your NamBuyer verification code | [reauthentication.html](reauthentication.html) |

The notification emails (offers, messages, listings) use the same layout and live in
../migration-branded-notification-emails.sql.
