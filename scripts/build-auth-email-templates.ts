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

for (const [name, content] of Object.entries(templates)) {
  writeFileSync(join(dir, `${name}.html`), renderEmail(content));
  console.log(`supabase/templates/${name}.html`);
}
