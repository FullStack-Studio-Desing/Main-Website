import type { Metadata } from "next";
import { Blocked, PreviewNote } from "@/components/studio/Blocked";
import { SetupSteps } from "@/components/studio/email/SetupSteps";
import { BackLink, PageIntro } from "@/components/studio/ui";
import { REPLY_DOMAIN } from "@/lib/email/mailboxes";
import { showPreview } from "@/lib/portal/sample";
import { requireAdmin } from "@/lib/portal/session";
import { emailSetupStatus, type EmailSetupStatus } from "@/server/email/store";

export const metadata: Metadata = {
  title: "Email setup · FullStack Studio CRM",
};

const previewStatus: EmailSetupStatus = {
  schema: true,
  apiKey: true,
  replyDomain: REPLY_DOMAIN,
  domain: {
    id: "preview",
    status: "pending",
    records: [{ record: "Receiving", type: "MX", name: "reply", value: "inbound-smtp.us-east-1.amazonaws.com", priority: 10, status: "pending" }],
  },
  webhook: { id: "preview" },
};

export default async function EmailSetupPage() {
  const session = await requireAdmin();

  if (session.kind !== "ready") {
    if (session.kind === "unconfigured" && showPreview()) {
      return (
        <>
          <Blocked session={session} />
          <PreviewNote />
          <div className="mt-8">
            <SetupView status={previewStatus} />
          </div>
        </>
      );
    }
    return <Blocked session={session} />;
  }

  return <SetupView status={await emailSetupStatus()} />;
}

function SetupView({ status }: { status: EmailSetupStatus }) {
  return (
    <div className="max-w-4xl space-y-6">
      <BackLink href="/admin/email">← Email</BackLink>
      <PageIntro
        title="Email setup"
        lede="Sending from Tech, Sales, and Info works right away. Replies need the reply subdomain DNS; new mail to those addresses also needs Hostinger forwards onto that subdomain."
      />
      <SetupSteps status={status} />
    </div>
  );
}
