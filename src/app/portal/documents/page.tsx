import type { Metadata } from "next";
import Link from "next/link";
import { BarChart3, FileSignature, FileText } from "lucide-react";
import { Blocked, PreviewNote, QueryError } from "@/components/studio/Blocked";
import { EmptyState, PageIntro, SectionCard, StatusBadge } from "@/components/studio/ui";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { formatDate, formatUsd } from "@/lib/portal/format";
import { listClientContracts, type ClientContract } from "@/lib/portal/project-queries";
import { getPortalHome } from "@/lib/portal/queries";
import { samplePortal, showPreview } from "@/lib/portal/sample";
import { requireClient } from "@/lib/portal/session";
import type { InvoiceRecord, ReportRecord } from "@/lib/portal/types";

export const metadata: Metadata = {
  title: "Documents · FullStack Studio",
};

export default async function PortalDocumentsPage() {
  const session = await requireClient();

  if (session.kind !== "ready") {
    if (session.kind === "unconfigured" && showPreview()) {
      const home = samplePortal();
      return (
        <>
          <Blocked session={session} />
          <PreviewNote />
          <div className="mt-12">
            <Documents contracts={[]} reports={home.reports} invoices={home.invoices} />
          </div>
        </>
      );
    }
    return <Blocked session={session} />;
  }

  if (!session.profile.client_id) {
    return <PageIntro title="Documents" lede="Your login is not linked to a company yet." />;
  }

  const [home, contracts] = await Promise.all([
    getPortalHome(session.profile.client_id),
    listClientContracts(session.profile.client_id),
  ]);
  if (!home.ok) return <QueryError reason={home.reason} />;
  if (!contracts.ok) return <QueryError reason={contracts.reason} />;

  return (
    <Documents
      contracts={contracts.data}
      reports={home.data?.reports ?? []}
      invoices={home.data?.invoices ?? []}
    />
  );
}

function Documents({
  contracts,
  reports,
  invoices,
}: {
  contracts: ClientContract[];
  reports: ReportRecord[];
  invoices: InvoiceRecord[];
}) {
  return (
    <div className="space-y-6">
      <PageIntro
        title="Documents"
        lede="Contracts, reports, and invoices the studio has shared with you, in one place."
      />

      <SectionCard
        title="Contracts & files"
        description="Agreements and files attached to your projects."
        contentClassName={contracts.length ? "px-0 pb-2" : undefined}
      >
        {contracts.length === 0 ? (
          <EmptyState icon={<FileSignature />} title="No documents shared yet" />
        ) : (
          <ul className="divide-y divide-border">
            {contracts.map((contract) => (
              <DocumentRow
                key={contract.id}
                title={contract.label || contract.file_name}
                meta={`${contract.uploaded_by_role === "client" ? "From you · " : ""}${contract.project_name} · ${formatDate(contract.created_at)} · ${formatSize(contract.size_bytes)}`}
                badge={<AcceptanceBadge contract={contract} />}
                action={
                  <Button asChild variant="outline" size="sm">
                    <a href={contract.download_url} target="_blank" rel="noopener noreferrer">
                      Open
                    </a>
                  </Button>
                }
              />
            ))}
          </ul>
        )}
      </SectionCard>

      <SectionCard
        title="Reports"
        description="Published monthly reports."
        contentClassName={reports.length ? "px-0 pb-2" : undefined}
      >
        {reports.length === 0 ? (
          <EmptyState icon={<BarChart3 />} title="No reports published yet" />
        ) : (
          <ul className="divide-y divide-border">
            {reports.map((report) => (
              <DocumentRow
                key={report.id}
                title={report.title}
                meta={`${report.period_label}${report.published_at ? ` · ${formatDate(report.published_at)}` : ""}`}
                action={
                  <Button asChild variant="ghost" size="sm">
                    <Link href={`/portal/reports/${report.id}`}>Read</Link>
                  </Button>
                }
              />
            ))}
          </ul>
        )}
      </SectionCard>

      <SectionCard
        title="Invoices"
        description="Every invoice issued to your company."
        contentClassName={invoices.length ? "px-0 pb-2" : undefined}
      >
        {invoices.length === 0 ? (
          <EmptyState icon={<FileText />} title="No invoices yet" />
        ) : (
          <ul className="divide-y divide-border">
            {invoices.map((invoice) => (
              <DocumentRow
                key={invoice.id}
                title={`${invoice.number} · ${invoice.title}`}
                meta={`${formatUsd(invoice.amount)} · ${formatDate(invoice.sent_at ?? invoice.created_at)}`}
                badge={<StatusBadge status={invoice.status} />}
                action={
                  <Button asChild variant="ghost" size="sm">
                    <Link href={`/portal/invoices/${invoice.id}`}>View</Link>
                  </Button>
                }
              />
            ))}
          </ul>
        )}
      </SectionCard>
    </div>
  );
}

function DocumentRow({
  title,
  meta,
  badge,
  action,
}: {
  title: string;
  meta: string;
  badge?: React.ReactNode;
  action: React.ReactNode;
}) {
  return (
    <li className="flex items-center gap-4 px-6 py-3">
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-medium text-foreground">{title}</p>
        <p className="truncate text-xs text-muted-foreground">{meta}</p>
      </div>
      {badge}
      {action}
    </li>
  );
}

function formatSize(bytes: number) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function AcceptanceBadge({ contract }: { contract: ClientContract }) {
  if (!contract.requires_acceptance || contract.uploaded_by_role === "client") return null;
  if (contract.acceptances.length) return <Badge variant="secondary">Accepted</Badge>;
  return (
    <Button asChild size="sm">
      <Link href={`/portal/projects/${contract.project_id}#contracts`}>Review &amp; accept</Link>
    </Button>
  );
}
