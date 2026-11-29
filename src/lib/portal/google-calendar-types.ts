export type GoogleEventResponse = "accepted" | "declined" | "tentative";

export type GoogleCalendarAttendee = {
  name: string;
  email: string | null;
  response: "accepted" | "declined" | "tentative" | "needsAction" | "unknown";
  optional: boolean;
  organizer: boolean;
  self: boolean;
};

export type GoogleCalendarConferenceEntry = {
  type: "video" | "phone" | "sip" | "more" | "other";
  label: string;
  uri: string | null;
  pin: string | null;
};

export type GoogleCalendarAttachment = {
  title: string;
  url: string;
  mimeType: string | null;
};

export type GoogleCalendarEvent = {
  id: string;
  title: string;
  htmlLink: string | null;
  location: string | null;
  description: string | null;
  status: "confirmed" | "tentative" | "cancelled" | "unknown";
  visibility: "default" | "public" | "private" | "confidential" | "unknown";
  busy: boolean;
  eventType: string | null;
  hangoutLink: string | null;
  conference: GoogleCalendarConferenceEntry[];
  organizerName: string | null;
  organizerEmail: string | null;
  creatorName: string | null;
  creatorEmail: string | null;
  attendees: GoogleCalendarAttendee[];
  attachments: GoogleCalendarAttachment[];
  recurring: boolean;
  recurrence: string[];
  createdAt: string | null;
  updatedAt: string | null;
  allDay: boolean;
  start: string;
  end: string | null;
  startTimeZone: string | null;
  endTimeZone: string | null;
};

export type GoogleCalendarConnection = {
  googleEmail: string;
  calendarId: string;
  connectedAt: string;
};

export type CalendarCardState =
  | {
      status: "connected";
      googleEmail: string;
      events: GoogleCalendarEvent[];
    }
  | { status: "not_connected" }
  | { status: "not_configured" }
  | { status: "error"; message?: string }
  | { status: "schema" };
