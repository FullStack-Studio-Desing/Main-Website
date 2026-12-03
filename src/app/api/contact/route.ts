import { NextRequest, NextResponse } from "next/server";
import { Resend } from "resend";
import { details, emailFrom, p, quote, renderEmail } from "@/server/email/layout";

export async function POST(request: NextRequest) {
  try {
    const apiKey = process.env.RESEND_API_KEY;
    const to = process.env.RESEND_TO;
    const from = emailFrom();

    if (!apiKey || !to) {
      console.error("Missing RESEND_API_KEY or RESEND_TO");
      return NextResponse.json(
        { error: "Email service is not configured" },
        { status: 500 }
      );
    }

    const body = await request.json();
    const { name, email, company, budget, message, service } = body;

    if (!name || !email || !message) {
      return NextResponse.json(
        { error: "Name, email, and message are required" },
        { status: 400 }
      );
    }

    const senderName = String(name);
    const senderEmail = String(email);

    const resend = new Resend(apiKey);

    const { error: notifyError } = await resend.emails.send({
      from,
      to: [to],
      replyTo: String(email),
      subject: `New Contact Form Submission from ${String(name)}`,
      html: renderEmail({
        audience: "studio",
        preheader: `${senderName}${company ? ` at ${String(company)}` : ""} sent a message.`,
        eyebrow: "Contact form",
        title: `New message from ${senderName}`,
        body:
          details([
            ["Name", senderName],
            ["Email", senderEmail],
            ["Company", company ? String(company) : null],
            ["Service", service ? String(service) : null],
            ["Budget", budget ? String(budget) : null],
          ]) + quote(String(message)),
        action: { label: `Reply to ${senderName}`, url: `mailto:${senderEmail}` },
      }),
    });

    if (notifyError) {
      console.error("Resend notify error:", notifyError);
      return NextResponse.json(
        { error: "Failed to send email" },
        { status: 500 }
      );
    }

    const { error: autoReplyError } = await resend.emails.send({
      from,
      to: [String(email)],
      subject: "Thanks for reaching out to FullStack Studio Design!",
      html: renderEmail({
        preheader: "We received your message and will reply within 24 hours.",
        eyebrow: "Message received",
        title: `Thanks for reaching out, ${senderName}!`,
        body:
          p("We've received your message and will get back to you within 24 hours.") +
          p("In the meantime, take a look at our services and plans."),
        action: { label: "Explore FullStack Studio", url: "https://fullstackstudiodesign.com" },
      }),
    });

    if (autoReplyError) {
      // Sandbox / unverified domain often blocks auto-reply to arbitrary addresses.
      console.warn("Resend auto-reply skipped:", autoReplyError);
    }

    return NextResponse.json(
      { message: "Email sent successfully" },
      { status: 200 }
    );
  } catch (error) {
    console.error("Error sending email:", error);
    return NextResponse.json(
      { error: "Failed to send email" },
      { status: 500 }
    );
  }
}
