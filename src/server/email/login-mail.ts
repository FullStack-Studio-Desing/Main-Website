import "server-only";
import { Resend } from "resend";
import { details, emailFrom, escapeHtml, p, renderEmail } from "@/server/email/layout";

/** Welcome email with a client's app login: sign-in link, email, and temporary password. */
export async function sendLoginEmail(input: {
  to: string;
  name: string | null;
  companyName: string;
  password: string;
  loginUrl: string;
  resetUrl: string;
}): Promise<{ ok: true } | { ok: false; message: string }> {
  const apiKey = process.env.RESEND_API_KEY?.trim();
  if (!apiKey) return { ok: false, message: "Add RESEND_API_KEY to send login emails." };

  const firstName = input.name?.split(" ")[0];
  const greeting = firstName ? `Hi ${escapeHtml(firstName)},` : "Hi,";
  const title = `Your ${input.companyName} login is ready`;
  const { error } = await new Resend(apiKey).emails.send({
    from: emailFrom(),
    to: [input.to],
    subject: `Your login for the ${input.companyName} client app`,
    html: renderEmail({
      preheader: "Sign in with your email and the temporary password inside.",
      eyebrow: "Client app",
      title,
      body:
        p(`${greeting} the FullStack Studio team set up your access to the ${escapeHtml(input.companyName)} client app, where you can follow projects, open support requests, and see your results.`) +
        details([
          ["Email", input.to],
          ["Temporary password", input.password],
        ]) +
        p(`Sign in with the details above, then choose your own password with “Forgot password” on the sign-in page.`),
      action: { label: "Sign in", url: input.loginUrl },
      secondary: { label: "Set my own password", url: input.resetUrl },
    }),
    text: [
      title,
      "",
      `Email: ${input.to}`,
      `Temporary password: ${input.password}`,
      "",
      `Sign in: ${input.loginUrl}`,
      `Choose your own password: ${input.resetUrl}`,
    ].join("\n"),
  });
  if (error) {
    console.error("[login-mail] send failed", error.message);
    return { ok: false, message: "The email could not be sent." };
  }
  return { ok: true };
}
