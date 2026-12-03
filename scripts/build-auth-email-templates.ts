// Writes the Supabase Auth email templates in supabase/templates/ from the shared branded layout.
// Run: npx tsx scripts/build-auth-email-templates.ts
// Supabase fills in the {{ .Placeholders }} when it sends each email.
import { writeFileSync } from "fs";
import { join } from "path";
import { details, p, renderEmail } from "../src/server/email/layout";

const dir = join(__dirname, "..", "supabase", "templates");
const link = "{{ .ConfirmationURL }}";
const ignore = p("If you didn't ask for this, you can ignore this email.");

const templates: Record<string, Parameters<typeof renderEmail>[0]> = {
  recovery: {
    preheader: "Reset your FullStack Studio portal password.",
    eyebrow: "Password reset",
    title: "Reset your password",
    body: p("We got a request to reset the password for your client portal. The link works once and expires in an hour.") + ignore,
    action: { label: "Choose a new password", url: link },
  },
  invite: {
    preheader: "You've been invited to the FullStack Studio client portal.",
    eyebrow: "Client portal",
    title: "You're invited",
    body: p("FullStack Studio set up a client portal for you: projects, invoices, support, and meetings in one place.") + p("Accept the invite to choose your password."),
    action: { label: "Accept invite", url: link },
  },
  magic_link: {
    preheader: "Your sign-in link for the FullStack Studio portal.",
    eyebrow: "Sign in",
    title: "Your sign-in link",
    body: p("Use this link to sign in to your client portal. It works once and expires in an hour.") + ignore,
    action: { label: "Sign in", url: link },
  },
  confirmation: {
    preheader: "Confirm your email for the FullStack Studio portal.",
    eyebrow: "Confirm email",
    title: "Confirm your email",
    body: p("Confirm this address to finish setting up your client portal account.") + ignore,
    action: { label: "Confirm email", url: link },
  },
  email_change: {
    preheader: "Confirm your new email address.",
    eyebrow: "Email change",
    title: "Confirm your new email",
    body:
      details([
        ["Current", "{{ .Email }}"],
        ["New", "{{ .NewEmail }}"],
      ]) + p("Confirm to start signing in with your new address.") + ignore,
    action: { label: "Confirm new email", url: link },
  },
  reauthentication: {
    preheader: "Your FullStack Studio verification code.",
    eyebrow: "Verification",
    title: "Your verification code",
    body:
      p("Enter this code to confirm it's you:") +
      `<p style="margin:0 0 20px;font-family:Menlo,Consolas,monospace;font-size:30px;font-weight:700;letter-spacing:6px;color:#122314;">{{ .Token }}</p>` +
      ignore,
  },
};

// Security notifications: sent after the change, no action link. Supabase calls these
// password_changed, email_changed, and so on under [auth.email.notification.*].
const notice = (what: string) =>
  p(`If you made this change, you're all set.`) +
  p(`If you didn't, reset your password right away and email <a href="mailto:info@fullstackstudiodesign.com" style="color:#3e5b43;font-weight:600;">info@fullstackstudiodesign.com</a> so we can secure ${what}.`);

Object.assign(templates, {
  password_changed_notification: {
    preheader: "The password for your FullStack Studio portal was changed.",
    eyebrow: "Security",
    title: "Your password was changed",
    body: p("The password for {{ .Email }} was just changed.") + notice("your account"),
  },
  email_changed_notification: {
    preheader: "The email on your FullStack Studio portal was changed.",
    eyebrow: "Security",
    title: "Your sign-in email was changed",
    body:
      details([
        ["Old email", "{{ .OldEmail }}"],
        ["New email", "{{ .Email }}"],
      ]) + notice("your account"),
  },
  phone_changed_notification: {
    preheader: "The phone number on your FullStack Studio portal was changed.",
    eyebrow: "Security",
    title: "Your phone number was changed",
    body:
      details([
        ["Account", "{{ .Email }}"],
        ["Old phone", "{{ .OldPhone }}"],
        ["New phone", "{{ .Phone }}"],
      ]) + notice("your account"),
  },
  identity_linked_notification: {
    preheader: "A new sign-in method was added to your FullStack Studio portal.",
    eyebrow: "Security",
    title: "New sign-in method added",
    body: p("{{ .Provider }} sign-in was linked to {{ .Email }}.") + notice("your account"),
  },
  identity_unlinked_notification: {
    preheader: "A sign-in method was removed from your FullStack Studio portal.",
    eyebrow: "Security",
    title: "Sign-in method removed",
    body: p("{{ .Provider }} sign-in was removed from {{ .Email }}.") + notice("your account"),
  },
  mfa_factor_enrolled_notification: {
    preheader: "Two-step verification was added to your FullStack Studio portal.",
    eyebrow: "Security",
    title: "Two-step verification added",
    body: p("A {{ .FactorType }} verification method was added to {{ .Email }}.") + notice("your account"),
  },
  mfa_factor_unenrolled_notification: {
    preheader: "Two-step verification was removed from your FullStack Studio portal.",
    eyebrow: "Security",
    title: "Two-step verification removed",
    body: p("A {{ .FactorType }} verification method was removed from {{ .Email }}.") + notice("your account"),
  },
} satisfies Record<string, Parameters<typeof renderEmail>[0]>);

for (const [name, content] of Object.entries(templates)) {
  writeFileSync(join(dir, `${name}.html`), renderEmail(content));
  console.log(`supabase/templates/${name}.html`);
}
