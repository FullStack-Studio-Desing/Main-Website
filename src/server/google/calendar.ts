import "server-only";
import type {
  GoogleCalendarAttachment,
  GoogleCalendarAttendee,
  GoogleCalendarConferenceEntry,
  GoogleCalendarConnection,
  GoogleCalendarEvent,
  GoogleEventResponse,
} from "@/lib/portal/google-calendar-types";
import { createAdminClient, hasServiceRole } from "@/lib/supabase/admin";

export type { GoogleCalendarConnection, GoogleCalendarEvent, GoogleEventResponse };

const AUTH_URL = "https://accounts.google.com/o/oauth2/v2/auth";
const TOKEN_URL = "https://oauth2.googleapis.com/token";
const REVOKE_URL = "https://oauth2.googleapis.com/revoke";
const USERINFO_URL = "https://www.googleapis.com/oauth2/v2/userinfo";
/** Read + update events (needed to RSVP / approve invites). */
const CALENDAR_SCOPE = "https://www.googleapis.com/auth/calendar.events";
const EMAIL_SCOPE = "https://www.googleapis.com/auth/userinfo.email";

type TokenRow = {
  user_id: string;
  google_email: string;
  refresh_token: string;
  access_token: string | null;
  access_token_expires_at: string | null;
  calendar_id: string;
  connected_at: string;
};

function siteOrigin() {
  return (
    process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/$/, "") ||
    process.env.NEXT_PUBLIC_APP_URL?.replace(/\/$/, "") ||
    "http://localhost:3000"
  );
}

export function isGoogleCalendarConfigured() {
  return Boolean(
    process.env.GOOGLE_CLIENT_ID?.trim() && process.env.GOOGLE_CLIENT_SECRET?.trim(),
  );
}

export function googleCalendarRedirectUri() {
  const override = process.env.GOOGLE_REDIRECT_URI?.trim();
  if (override) return override.replace(/\/$/, "");
  return `${siteOrigin()}/api/google/calendar/callback`;
}

function clientCredentials() {
  const clientId = process.env.GOOGLE_CLIENT_ID?.trim();
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET?.trim();
  if (!clientId || !clientSecret) {
    throw new Error("Google Calendar OAuth is not configured.");
  }
  return { clientId, clientSecret };
}

export function buildGoogleAuthUrl(state: string) {
  const { clientId } = clientCredentials();
  const params = new URLSearchParams({
    client_id: clientId,
    redirect_uri: googleCalendarRedirectUri(),
    response_type: "code",
    scope: `${CALENDAR_SCOPE} ${EMAIL_SCOPE}`,
    access_type: "offline",
    prompt: "consent",
    include_granted_scopes: "true",
    state,
  });
  return `${AUTH_URL}?${params.toString()}`;
}

type TokenResponse = {
  access_token: string;
  expires_in: number;
  refresh_token?: string;
  scope?: string;
  token_type?: string;
};

async function exchangeCode(code: string): Promise<TokenResponse> {
  const { clientId, clientSecret } = clientCredentials();
  const body = new URLSearchParams({
    code,
    client_id: clientId,
    client_secret: clientSecret,
    redirect_uri: googleCalendarRedirectUri(),
    grant_type: "authorization_code",
  });
  const res = await fetch(TOKEN_URL, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body,
    cache: "no-store",
  });
  if (!res.ok) {
    const text = await res.text();
    console.error("[google-calendar] code exchange failed", res.status, text);
    throw new Error("Google did not accept the authorization code.");
  }
  return (await res.json()) as TokenResponse;
}

async function refreshAccessToken(refreshToken: string): Promise<TokenResponse> {
  const { clientId, clientSecret } = clientCredentials();
  const body = new URLSearchParams({
    client_id: clientId,
    client_secret: clientSecret,
    refresh_token: refreshToken,
    grant_type: "refresh_token",
  });
  const res = await fetch(TOKEN_URL, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body,
    cache: "no-store",
  });
  if (!res.ok) {
    const text = await res.text();
    console.error("[google-calendar] refresh failed", res.status, text);
    throw new Error("Could not refresh the Google Calendar token.");
  }
  return (await res.json()) as TokenResponse;
}

async function fetchGoogleEmail(accessToken: string) {
  const res = await fetch(USERINFO_URL, {
    headers: { Authorization: `Bearer ${accessToken}` },
    cache: "no-store",
  });
  if (!res.ok) {
    console.error("[google-calendar] userinfo failed", res.status);
    return null;
  }
  const data = (await res.json()) as { email?: string };
  return data.email?.trim().toLowerCase() || null;
}

export async function saveGoogleCalendarConnection(userId: string, code: string) {
  if (!hasServiceRole()) throw new Error("Service role is required to store calendar tokens.");
  const tokens = await exchangeCode(code);
  if (!tokens.refresh_token) {
    throw new Error(
      "Google did not return a refresh token. Disconnect the app in your Google account and try again.",
    );
  }
  const email = (await fetchGoogleEmail(tokens.access_token)) || "unknown@google";
  const expiresAt = new Date(Date.now() + Math.max(tokens.expires_in - 60, 60) * 1000).toISOString();
  const db = createAdminClient();
  const saved = await db.from("admin_google_calendar").upsert(
    {
      user_id: userId,
      google_email: email,
      refresh_token: tokens.refresh_token,
      access_token: tokens.access_token,
      access_token_expires_at: expiresAt,
      calendar_id: "primary",
      connected_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    },
    { onConflict: "user_id" },
  );
  if (saved.error) {
    console.error("[google-calendar] upsert failed", saved.error.message);
    throw new Error("Could not save the Google Calendar connection.");
  }
  return { googleEmail: email };
}

type LoadResult =
  | { ok: true; row: TokenRow | null }
  | { ok: false; reason: "schema" | "error" };

async function loadConnection(userId: string): Promise<LoadResult> {
  if (!hasServiceRole()) return { ok: true, row: null };
  const db = createAdminClient();
  const res = await db
    .from("admin_google_calendar")
    .select(
      "user_id, google_email, refresh_token, access_token, access_token_expires_at, calendar_id, connected_at",
    )
    .eq("user_id", userId)
    .maybeSingle();
  if (res.error) {
    if (res.error.code === "42P01" || res.error.code === "PGRST205") {
      return { ok: false, reason: "schema" };
    }
    console.error("[google-calendar] load failed", res.error.message);
    return { ok: false, reason: "error" };
  }
  return { ok: true, row: (res.data as TokenRow | null) ?? null };
}

export async function getGoogleCalendarConnection(
  userId: string,
): Promise<GoogleCalendarConnection | null> {
  const loaded = await loadConnection(userId);
  if (!loaded.ok || !loaded.row) return null;
  return {
    googleEmail: loaded.row.google_email,
    calendarId: loaded.row.calendar_id,
    connectedAt: loaded.row.connected_at,
  };
}

async function getAccessToken(
  userId: string,
): Promise<
  | { ok: true; token: string; row: TokenRow }
  | { ok: false; reason: "not_connected" | "schema" | "error"; message?: string }
> {
  const loaded = await loadConnection(userId);
  if (!loaded.ok) return { ok: false, reason: loaded.reason };
  if (!loaded.row) return { ok: false, reason: "not_connected" };
  const row = loaded.row;

  const expiresAt = row.access_token_expires_at
    ? Date.parse(row.access_token_expires_at)
    : 0;
  if (row.access_token && expiresAt > Date.now() + 30_000) {
    return { ok: true, token: row.access_token, row };
  }

  try {
    const refreshed = await refreshAccessToken(row.refresh_token);
    const nextExpires = new Date(
      Date.now() + Math.max(refreshed.expires_in - 60, 60) * 1000,
    ).toISOString();
    const db = createAdminClient();
    await db
      .from("admin_google_calendar")
      .update({
        access_token: refreshed.access_token,
        access_token_expires_at: nextExpires,
        // Google rarely rotates refresh tokens; keep the old one unless a new one arrives.
        ...(refreshed.refresh_token ? { refresh_token: refreshed.refresh_token } : {}),
      })
      .eq("user_id", userId);

    return {
      ok: true,
      token: refreshed.access_token,
      row: {
        ...row,
        access_token: refreshed.access_token,
        access_token_expires_at: nextExpires,
        refresh_token: refreshed.refresh_token ?? row.refresh_token,
      },
    };
  } catch (error) {
    console.error("[google-calendar] token error", error);
    return {
      ok: false,
      reason: "error",
      message: error instanceof Error ? error.message : "Could not refresh Google access.",
    };
  }
}

export async function listUpcomingGoogleEvents(
  userId: string,
  opts?: { days?: number; max?: number; timeMin?: string; timeMax?: string },
): Promise<
  | { ok: true; events: GoogleCalendarEvent[]; connection: GoogleCalendarConnection }
  | {
      ok: false;
      reason: "not_connected" | "not_configured" | "schema" | "error";
      message?: string;
    }
> {
  if (!isGoogleCalendarConfigured()) return { ok: false, reason: "not_configured" };

  const auth = await getAccessToken(userId);
  if (!auth.ok) {
    return { ok: false, reason: auth.reason, message: auth.message };
  }

  const days = opts?.days ?? 14;
  const max = opts?.max ?? 100;
  const timeMin = opts?.timeMin ?? new Date().toISOString();
  const timeMax =
    opts?.timeMax ?? new Date(Date.now() + days * 86_400_000).toISOString();
  const calendarId = encodeURIComponent(auth.row.calendar_id || "primary");
  const params = new URLSearchParams({
    timeMin,
    timeMax,
    singleEvents: "true",
    orderBy: "startTime",
    maxResults: String(max),
    conferenceDataVersion: "1",
    supportsAttachments: "true",
  });

  const res = await fetch(
    `https://www.googleapis.com/calendar/v3/calendars/${calendarId}/events?${params}`,
    {
      headers: { Authorization: `Bearer ${auth.token}` },
      cache: "no-store",
    },
  );

  if (!res.ok) {
    const text = await res.text();
    console.error("[google-calendar] events failed", res.status, text);
    return { ok: false, reason: "error", message: "Could not load calendar events." };
  }

  const data = (await res.json()) as { items?: GoogleApiEvent[] };
  const events = (data.items ?? [])
    .filter((item) => item.id && (item.start?.dateTime || item.start?.date))
    .map(mapGoogleEvent);

  return {
    ok: true,
    events,
    connection: {
      googleEmail: auth.row.google_email,
      calendarId: auth.row.calendar_id,
      connectedAt: auth.row.connected_at,
    },
  };
}

type GoogleApiEvent = {
  id?: string;
  summary?: string;
  description?: string;
  status?: string;
  visibility?: string;
  transparency?: string;
  eventType?: string;
  htmlLink?: string;
  hangoutLink?: string;
  location?: string;
  created?: string;
  updated?: string;
  recurringEventId?: string;
  recurrence?: string[];
  creator?: { email?: string; displayName?: string; self?: boolean };
  organizer?: { email?: string; displayName?: string; self?: boolean };
  attendees?: Array<{
    email?: string;
    displayName?: string;
    responseStatus?: string;
    optional?: boolean;
    organizer?: boolean;
    self?: boolean;
  }>;
  attachments?: Array<{
    title?: string;
    fileUrl?: string;
    mimeType?: string;
  }>;
  conferenceData?: {
    entryPoints?: Array<{
      entryPointType?: string;
      uri?: string;
      label?: string;
      pin?: string;
    }>;
  };
  start?: { dateTime?: string; date?: string; timeZone?: string };
  end?: { dateTime?: string; date?: string; timeZone?: string };
};

function mapResponseStatus(
  value: string | undefined,
): GoogleCalendarAttendee["response"] {
  if (value === "accepted" || value === "declined" || value === "tentative" || value === "needsAction") {
    return value;
  }
  return "unknown";
}

function mapConferenceType(
  value: string | undefined,
): GoogleCalendarConferenceEntry["type"] {
  if (value === "video" || value === "phone" || value === "sip" || value === "more") {
    return value;
  }
  return "other";
}

function mapGoogleEvent(item: GoogleApiEvent): GoogleCalendarEvent {
  const allDay = Boolean(item.start?.date && !item.start?.dateTime);
  const attendees: GoogleCalendarAttendee[] = (item.attendees ?? [])
    .map((person) => {
      const email = person.email?.trim() || null;
      const name = person.displayName?.trim() || email || "Guest";
      return {
        name,
        email,
        response: mapResponseStatus(person.responseStatus),
        optional: Boolean(person.optional),
        organizer: Boolean(person.organizer),
        self: Boolean(person.self),
      };
    })
    .sort((a, b) => Number(b.organizer) - Number(a.organizer) || a.name.localeCompare(b.name));

  const conference: GoogleCalendarConferenceEntry[] = (
    item.conferenceData?.entryPoints ?? []
  )
    .map((entry) => ({
      type: mapConferenceType(entry.entryPointType),
      label: entry.label?.trim() || entry.uri?.trim() || entry.entryPointType || "Join",
      uri: entry.uri?.trim() || null,
      pin: entry.pin?.trim() || null,
    }))
    .filter((entry) => entry.uri || entry.label);

  const attachments: GoogleCalendarAttachment[] = (item.attachments ?? [])
    .map((file) => ({
      title: file.title?.trim() || "Attachment",
      url: file.fileUrl?.trim() || "",
      mimeType: file.mimeType?.trim() || null,
    }))
    .filter((file) => file.url);

  const status =
    item.status === "confirmed" || item.status === "tentative" || item.status === "cancelled"
      ? item.status
      : "unknown";
  const visibility =
    item.visibility === "default" ||
    item.visibility === "public" ||
    item.visibility === "private" ||
    item.visibility === "confidential"
      ? item.visibility
      : "unknown";

  return {
    id: String(item.id),
    title: item.summary?.trim() || "(No title)",
    htmlLink: item.htmlLink ?? null,
    location: item.location?.trim() || null,
    description: item.description?.trim() || null,
    status,
    visibility,
    busy: item.transparency !== "transparent",
    eventType: item.eventType?.trim() || null,
    hangoutLink: item.hangoutLink?.trim() || null,
    conference,
    organizerName: item.organizer?.displayName?.trim() || null,
    organizerEmail: item.organizer?.email?.trim() || null,
    creatorName: item.creator?.displayName?.trim() || null,
    creatorEmail: item.creator?.email?.trim() || null,
    attendees,
    attachments,
    recurring: Boolean(item.recurringEventId || (item.recurrence && item.recurrence.length)),
    recurrence: item.recurrence ?? [],
    createdAt: item.created ?? null,
    updatedAt: item.updated ?? null,
    allDay,
    start: item.start?.dateTime || item.start?.date || "",
    end: item.end?.dateTime || item.end?.date || null,
    startTimeZone: item.start?.timeZone?.trim() || null,
    endTimeZone: item.end?.timeZone?.trim() || null,
  };
}

export async function respondToGoogleCalendarEvent(
  userId: string,
  eventId: string,
  response: GoogleEventResponse,
): Promise<{ notice: string } | { error: string }> {
  if (!isGoogleCalendarConfigured()) {
    return { error: "Google Calendar is not configured on the server." };
  }
  if (!eventId.trim()) return { error: "That event could not be found." };

  const auth = await getAccessToken(userId);
  if (!auth.ok) {
    if (auth.reason === "not_connected") {
      return { error: "Connect Google Calendar first." };
    }
    return { error: auth.message ?? "Could not access Google Calendar." };
  }

  const calendarId = encodeURIComponent(auth.row.calendar_id || "primary");
  const encodedEventId = encodeURIComponent(eventId);
  const headers = {
    Authorization: `Bearer ${auth.token}`,
    "Content-Type": "application/json",
  };

  const existing = await fetch(
    `https://www.googleapis.com/calendar/v3/calendars/${calendarId}/events/${encodedEventId}`,
    { headers: { Authorization: `Bearer ${auth.token}` }, cache: "no-store" },
  );
  if (!existing.ok) {
    const text = await existing.text();
    console.error("[google-calendar] load event failed", existing.status, text);
    return { error: "Could not load that event from Google." };
  }

  const event = (await existing.json()) as {
    attendees?: Array<{
      email?: string;
      displayName?: string;
      responseStatus?: string;
      optional?: boolean;
      organizer?: boolean;
      self?: boolean;
    }>;
  };

  const attendees = [...(event.attendees ?? [])];
  const selfIndex = attendees.findIndex((person) => person.self);
  if (selfIndex < 0) {
    return { error: "You are not on the guest list for this event, so it can’t be approved here." };
  }

  attendees[selfIndex] = { ...attendees[selfIndex], responseStatus: response };

  const patched = await fetch(
    `https://www.googleapis.com/calendar/v3/calendars/${calendarId}/events/${encodedEventId}?sendUpdates=all`,
    {
      method: "PATCH",
      headers,
      body: JSON.stringify({ attendees }),
      cache: "no-store",
    },
  );

  if (!patched.ok) {
    const text = await patched.text();
    console.error("[google-calendar] RSVP failed", patched.status, text);
    if (patched.status === 403) {
      return {
        error:
          "Google denied the update. Disconnect and reconnect Calendar to grant event edit access, then try again.",
      };
    }
    return { error: "Could not update your response on Google Calendar." };
  }

  const label =
    response === "accepted" ? "approved" : response === "declined" ? "declined" : "marked as maybe";
  return { notice: `Event ${label}.` };
}

export type CreateGoogleMeetInput = {
  title: string;
  description?: string;
  start: string; // ISO datetime local or absolute
  end: string;
  timeZone: string;
  attendeeEmails: string[];
  withMeet?: boolean;
};

export type UpdateGoogleEventInput = {
  title: string;
  description?: string;
  location?: string;
  /** Wall-clock `YYYY-MM-DDTHH:mm:ss` for timed, or `YYYY-MM-DD` for all-day. */
  start: string;
  end: string;
  timeZone: string;
  allDay: boolean;
  attendeeEmails: string[];
};

export async function createGoogleMeetEvent(
  userId: string,
  input: CreateGoogleMeetInput,
): Promise<{ notice: string; eventId: string; hangoutLink: string | null } | { error: string }> {
  if (!isGoogleCalendarConfigured()) {
    return { error: "Google Calendar is not configured on the server." };
  }

  const title = input.title.trim();
  if (!title) return { error: "Add a meeting title." };
  if (!input.start || !input.end) return { error: "Pick a start and end time." };
  if (input.end <= input.start) return { error: "End time must be after the start time." };

  const emails = [
    ...new Set(
      input.attendeeEmails
        .map((email) => email.trim().toLowerCase())
        .filter((email) => email.length > 0 && email.includes("@")),
    ),
  ];

  const auth = await getAccessToken(userId);
  if (!auth.ok) {
    if (auth.reason === "not_connected") {
      return { error: "Connect Google Calendar in Config first." };
    }
    return { error: auth.message ?? "Could not access Google Calendar." };
  }

  const withMeet = input.withMeet !== false;
  const timeZone = input.timeZone.trim() || "UTC";
  const requestId = `meet-${userId.slice(0, 8)}-${Date.now().toString(36)}`;

  const body: Record<string, unknown> = {
    summary: title,
    description: input.description?.trim() || undefined,
    // Wall-clock + timeZone (Google interprets local times without a Z suffix).
    start: { dateTime: input.start, timeZone },
    end: { dateTime: input.end, timeZone },
    attendees: emails.map((email) => ({ email })),
  };

  if (withMeet) {
    body.conferenceData = {
      createRequest: {
        requestId,
        conferenceSolutionKey: { type: "hangoutsMeet" },
      },
    };
  }

  const calendarId = encodeURIComponent(auth.row.calendar_id || "primary");
  const params = new URLSearchParams({
    conferenceDataVersion: withMeet ? "1" : "0",
    sendUpdates: emails.length ? "all" : "none",
  });

  const res = await fetch(
    `https://www.googleapis.com/calendar/v3/calendars/${calendarId}/events?${params}`,
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${auth.token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(body),
      cache: "no-store",
    },
  );

  if (!res.ok) {
    const text = await res.text();
    console.error("[google-calendar] create event failed", res.status, text);
    if (res.status === 403) {
      return {
        error:
          "Google denied creating the event. Disconnect and reconnect Calendar in Config, then try again.",
      };
    }
    return { error: "Could not create the meeting on Google Calendar." };
  }

  const created = (await res.json()) as {
    id?: string;
    hangoutLink?: string;
    conferenceData?: { entryPoints?: Array<{ entryPointType?: string; uri?: string }> };
  };
  const hangoutLink =
    created.hangoutLink?.trim() ||
    created.conferenceData?.entryPoints?.find((entry) => entry.entryPointType === "video")?.uri?.trim() ||
    null;

  const guestNote = emails.length
    ? ` Invites sent to ${emails.length} guest${emails.length === 1 ? "" : "s"}.`
    : "";
  const meetNote = hangoutLink ? " Google Meet link added." : withMeet ? " Meeting created." : " Event created.";

  return {
    notice: `${meetNote}${guestNote}`.trim(),
    eventId: created.id ?? "",
    hangoutLink,
  };
}

export async function updateGoogleCalendarEvent(
  userId: string,
  eventId: string,
  input: UpdateGoogleEventInput,
): Promise<{ notice: string; event: GoogleCalendarEvent } | { error: string }> {
  if (!isGoogleCalendarConfigured()) {
    return { error: "Google Calendar is not configured on the server." };
  }
  if (!eventId.trim()) return { error: "That event could not be found." };

  const title = input.title.trim();
  if (!title) return { error: "Add a meeting title." };
  if (!input.start || !input.end) return { error: "Pick a start and end time." };
  if (input.end <= input.start) return { error: "End time must be after the start time." };

  const emails = [
    ...new Set(
      input.attendeeEmails
        .map((email) => email.trim().toLowerCase())
        .filter((email) => email.length > 0 && email.includes("@")),
    ),
  ];

  const auth = await getAccessToken(userId);
  if (!auth.ok) {
    if (auth.reason === "not_connected") {
      return { error: "Connect Google Calendar in Config first." };
    }
    return { error: auth.message ?? "Could not access Google Calendar." };
  }

  const calendarId = encodeURIComponent(auth.row.calendar_id || "primary");
  const encodedEventId = encodeURIComponent(eventId);
  const headers = {
    Authorization: `Bearer ${auth.token}`,
    "Content-Type": "application/json",
  };

  const existing = await fetch(
    `https://www.googleapis.com/calendar/v3/calendars/${calendarId}/events/${encodedEventId}`,
    { headers: { Authorization: `Bearer ${auth.token}` }, cache: "no-store" },
  );
  if (!existing.ok) {
    const text = await existing.text();
    console.error("[google-calendar] load event for update failed", existing.status, text);
    return { error: "Could not load that event from Google." };
  }

  const current = (await existing.json()) as GoogleApiEvent & {
    attendees?: Array<{
      email?: string;
      displayName?: string;
      responseStatus?: string;
      optional?: boolean;
      organizer?: boolean;
      self?: boolean;
      resource?: boolean;
    }>;
  };

  const timeZone = input.timeZone.trim() || current.start?.timeZone || "UTC";
  const start = input.allDay
    ? { date: input.start.slice(0, 10) }
    : { dateTime: input.start, timeZone };
  const end = input.allDay
    ? { date: input.end.slice(0, 10) }
    : { dateTime: input.end, timeZone };

  const previousByEmail = new Map(
    (current.attendees ?? [])
      .filter((person) => person.email)
      .map((person) => [person.email!.trim().toLowerCase(), person]),
  );
  const attendees = emails.map((email) => {
    const prior = previousByEmail.get(email);
    if (prior) return { ...prior, email };
    return { email };
  });

  const body: Record<string, unknown> = {
    summary: title,
    description: input.description?.trim() || null,
    location: input.location?.trim() || null,
    start,
    end,
    attendees,
  };

  const patched = await fetch(
    `https://www.googleapis.com/calendar/v3/calendars/${calendarId}/events/${encodedEventId}?conferenceDataVersion=1&sendUpdates=all`,
    {
      method: "PATCH",
      headers,
      body: JSON.stringify(body),
      cache: "no-store",
    },
  );

  if (!patched.ok) {
    const text = await patched.text();
    console.error("[google-calendar] update event failed", patched.status, text);
    if (patched.status === 403) {
      return {
        error:
          "Google denied editing this event. You may not be the organizer, or Calendar needs a reconnect in Config.",
      };
    }
    return { error: "Could not update the event on Google Calendar." };
  }

  const updated = (await patched.json()) as GoogleApiEvent;
  return {
    notice: "Event updated.",
    event: mapGoogleEvent(updated),
  };
}

export async function deleteGoogleCalendarEvent(
  userId: string,
  eventId: string,
): Promise<{ notice: string } | { error: string }> {
  if (!isGoogleCalendarConfigured()) {
    return { error: "Google Calendar is not configured on the server." };
  }
  if (!eventId.trim()) return { error: "That event could not be found." };

  const auth = await getAccessToken(userId);
  if (!auth.ok) {
    if (auth.reason === "not_connected") {
      return { error: "Connect Google Calendar in Config first." };
    }
    return { error: auth.message ?? "Could not access Google Calendar." };
  }

  const calendarId = encodeURIComponent(auth.row.calendar_id || "primary");
  const encodedEventId = encodeURIComponent(eventId);
  const res = await fetch(
    `https://www.googleapis.com/calendar/v3/calendars/${calendarId}/events/${encodedEventId}?sendUpdates=all`,
    {
      method: "DELETE",
      headers: { Authorization: `Bearer ${auth.token}` },
      cache: "no-store",
    },
  );

  // 204 success; 410 already gone
  if (!res.ok && res.status !== 410) {
    const text = await res.text();
    console.error("[google-calendar] delete event failed", res.status, text);
    if (res.status === 403) {
      return {
        error:
          "Google denied deleting this event. You may not be the organizer, or Calendar needs a reconnect in Config.",
      };
    }
    return { error: "Could not delete the event on Google Calendar." };
  }

  return { notice: "Event deleted." };
}

export async function disconnectGoogleCalendar(userId: string) {
  if (!hasServiceRole()) return { error: "Service role is not configured." };
  const loaded = await loadConnection(userId);
  if (!loaded.ok) {
    return {
      error:
        loaded.reason === "schema"
          ? "Run the Google Calendar SQL migration, then try again."
          : "Could not disconnect Google Calendar.",
    };
  }
  if (!loaded.row) return { notice: "Google Calendar was not connected." };
  const row = loaded.row;

  try {
    await fetch(`${REVOKE_URL}?token=${encodeURIComponent(row.refresh_token)}`, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      cache: "no-store",
    });
  } catch (error) {
    console.warn("[google-calendar] revoke failed", error);
  }

  const db = createAdminClient();
  const deleted = await db.from("admin_google_calendar").delete().eq("user_id", userId);
  if (deleted.error) {
    console.error("[google-calendar] delete failed", deleted.error.message);
    return { error: "Could not disconnect Google Calendar." };
  }
  return { notice: "Google Calendar disconnected." };
}
