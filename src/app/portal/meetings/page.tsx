import type { Metadata } from "next";
import { CalendarDays, CalendarPlus, MapPin, Users, Video } from "lucide-react";
import { Blocked, PreviewNote, QueryError } from "@/components/studio/Blocked";
import { EmptyState, PageIntro, SectionCard } from "@/components/studio/ui";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { companyEmails, listCompanyLogins } from "@/lib/portal/company-queries";
import { formatMeetingTime } from "@/lib/portal/portal-activity";
import { getClientBundle } from "@/lib/portal/queries";
import { showPreview } from "@/lib/portal/sample";
import { requireClient } from "@/lib/portal/session";
import { GOOGLE_SCHEDULE_URL } from "@/lib/scheduling";
import { MeetingRequestList, RequestMeetingDialog } from "@/components/studio/portal/MeetingRequests";
import { listClientMeetingRequests, type MeetingRequestsResult } from "@/lib/portal/meeting-queries";
import {
  listClientMeetings,
  type ClientMeeting,
  type ClientMeetingsResult,
} from "@/server/google/client-meetings";

export const metadata: Metadata = {
  title: "Meetings · FullStack Studio",
};

export default async function PortalMeetingsPage() {
  const session = await requireClient();

  if (session.kind !== "ready") {
    if (session.kind === "unconfigured" && showPreview()) {
      return (
        <>
          <Blocked session={session} />
          <PreviewNote />
          <div className="mt-12">
            <Meetings result={sampleMeetings()} requests={{ ready: true, requests: [] }} />
          </div>
        </>
      );
    }
    return <Blocked session={session} />;
  }

  if (!session.profile.client_id) {
    return <PageIntro title="Meetings" lede="Your login is not linked to a company yet." />;
  }

  const bundle = await getClientBundle(session.profile.client_id);
  if (!bundle.ok) return <QueryError reason={bundle.reason} />;
  if (!bundle.data) {
    return <PageIntro title="Meetings" lede="We could not find your company record." />;
  }

  const logins = (await listCompanyLogins(session.profile.client_id)) ?? [];
  const emails = companyEmails(bundle.data.client, [
    ...logins,
    { id: session.userId, email: session.email, full_name: null },
  ]);
  const [result, requests] = await Promise.all([
    listClientMeetings(emails),
    listClientMeetingRequests(session.profile.client_id),
  ]);

  return <Meetings result={result} requests={requests} />;
}

function Meetings({
  result,
  requests,
}: {
  result: ClientMeetingsResult;
  requests: MeetingRequestsResult;
}) {
  return (
    <div className="space-y-6">
      <PageIntro
        title="Meetings"
        lede="Request a meeting with times that work for you, or grab an open slot. Join links show up here once it's confirmed."
        action={
          <>
            <Button asChild variant="outline">
              <a href={GOOGLE_SCHEDULE_URL} target="_blank" rel="noopener noreferrer">
                <CalendarPlus />
                Book an open slot
              </a>
            </Button>
            {requests.ready ? <RequestMeetingDialog /> : null}
          </>
        }
      />

      {requests.ready && requests.requests.length ? (
        <SectionCard
          title="Your requests"
          description="Meetings you asked for. Confirmed ones also land in your calendar."
          contentClassName="px-0 pb-2"
        >
          <MeetingRequestList requests={requests.requests} />
        </SectionCard>
      ) : null}

      {result.status === "unavailable" ? (
        <EmptyState
          icon={<CalendarDays />}
          title="Meetings are not synced yet"
          description="Request a meeting or book an open slot. Your invite will still arrive by email."
        />
      ) : (
        <>
          <SectionCard
            title="Upcoming"
            description="The next 60 days."
            contentClassName={result.upcoming.length ? "px-0 pb-2" : undefined}
          >
            {result.upcoming.length === 0 ? (
              <EmptyState
                icon={<CalendarDays />}
                title="Nothing scheduled"
                description="Request a meeting when you want to talk through a project, a report, or your plan."
              />
            ) : (
              <MeetingList meetings={result.upcoming} upcoming />
            )}
          </SectionCard>

          {result.past.length ? (
            <SectionCard
              title="Recent"
              description="The last 30 days."
              contentClassName="px-0 pb-2"
            >
              <MeetingList meetings={result.past} />
            </SectionCard>
          ) : null}
        </>
      )}
    </div>
  );
}

function MeetingList({ meetings, upcoming = false }: { meetings: ClientMeeting[]; upcoming?: boolean }) {
  return (
    <ul className="divide-y divide-border">
      {meetings.map((meeting, index) => (
        <li
          key={meeting.id}
          className="flex flex-col gap-3 px-6 py-4 sm:flex-row sm:items-center sm:justify-between"
        >
          <div className="min-w-0 space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <p className="font-medium text-foreground">{meeting.title}</p>
              {upcoming && index === 0 ? <Badge>Next</Badge> : null}
            </div>
            <p className="text-sm text-muted-foreground">
              {formatMeetingTime(meeting.start, meeting.allDay)}
            </p>
            <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
              {meeting.location ? (
                <span className="inline-flex items-center gap-1">
                  <MapPin className="size-3.5" />
                  {meeting.location}
                </span>
              ) : null}
              {meeting.attendees.length ? (
                <span className="inline-flex items-center gap-1">
                  <Users className="size-3.5" />
                  {meeting.attendees.map((person) => person.name).join(", ")}
                </span>
              ) : null}
            </div>
          </div>
          {upcoming && meeting.joinUrl ? (
            <Button asChild variant="outline" size="sm" className="shrink-0">
              <a href={meeting.joinUrl} target="_blank" rel="noopener noreferrer">
                <Video />
                Join
              </a>
            </Button>
          ) : null}
        </li>
      ))}
    </ul>
  );
}

function sampleMeetings(): ClientMeetingsResult {
  const at = (days: number, hour: number) => {
    const date = new Date();
    date.setUTCDate(date.getUTCDate() + days);
    date.setUTCHours(hour, 0, 0, 0);
    return date.toISOString();
  };
  return {
    status: "ok",
    upcoming: [
      {
        id: "sample-1",
        title: "Monthly growth review",
        start: at(2, 16),
        end: at(2, 17),
        allDay: false,
        location: null,
        joinUrl: "https://meet.google.com/",
        organizerName: "FullStack Studio",
        attendees: [
          { name: "Diego", response: "accepted" },
          { name: "Ana Ruiz", response: "accepted" },
        ],
      },
    ],
    past: [
      {
        id: "sample-2",
        title: "Website kickoff",
        start: at(-9, 15),
        end: at(-9, 16),
        allDay: false,
        location: null,
        joinUrl: null,
        organizerName: "FullStack Studio",
        attendees: [{ name: "Diego", response: "accepted" }],
      },
    ],
  };
}
