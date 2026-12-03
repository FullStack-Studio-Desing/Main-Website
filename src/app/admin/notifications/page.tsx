import type { Metadata } from "next";
import { Blocked } from "@/components/studio/Blocked";
import { NotificationsFeed } from "@/components/studio/NotificationsFeed";
import { PageIntro } from "@/components/studio/ui";
import { loadAdminInbox } from "@/lib/portal/notification-queries";
import { requireAdmin } from "@/lib/portal/session";

export const metadata: Metadata = {
  title: "Notifications · FullStack Studio",
};

export default async function AdminNotificationsPage() {
  const session = await requireAdmin();
  if (session.kind !== "ready") return <Blocked session={session} />;
  const inbox = await loadAdminInbox(session.userId, 150);

  return (
    <div className="space-y-6">
      <PageIntro
        title="Notifications"
        lede="Everything clients do: new tickets and replies, meeting requests, payments, signed contracts, feedback, and saved cards."
      />
      <NotificationsFeed items={inbox.items} />
    </div>
  );
}
