// Delivers a notification row to each registered iPhone via APNs.
// Called by notify_client_devices with the x-push-secret header.

const encoder = new TextEncoder();

function bytesToBase64Url(bytes: Uint8Array) {
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary).replaceAll("+", "-").replaceAll("/", "_").replaceAll("=", "");
}

function pemToDer(pem: string) {
  const body = pem
    .replace(/-----BEGIN PRIVATE KEY-----/g, "")
    .replace(/-----END PRIVATE KEY-----/g, "")
    .replace(/\s/g, "");
  const raw = atob(body);
  const bytes = new Uint8Array(raw.length);
  for (let i = 0; i < raw.length; i++) bytes[i] = raw.charCodeAt(i);
  return bytes;
}

let cachedJwt: { token: string; exp: number } | null = null;

async function apnsJwt() {
  const now = Math.floor(Date.now() / 1000);
  if (cachedJwt && cachedJwt.exp - 60 > now) return cachedJwt.token;
  const keyPem = Deno.env.get("APNS_PRIVATE_KEY")?.replace(/\\n/g, "\n");
  const kid = Deno.env.get("APNS_KEY_ID");
  const team = Deno.env.get("APNS_TEAM_ID");
  if (!keyPem || !kid || !team) return null;
  const key = await crypto.subtle.importKey(
    "pkcs8",
    pemToDer(keyPem),
    { name: "ECDSA", namedCurve: "P-256" },
    false,
    ["sign"],
  );
  const header = bytesToBase64Url(encoder.encode(JSON.stringify({ alg: "ES256", kid })));
  const claims = bytesToBase64Url(encoder.encode(JSON.stringify({ iss: team, iat: now })));
  const signature = await crypto.subtle.sign(
    { name: "ECDSA", hash: "SHA-256" },
    key,
    encoder.encode(`${header}.${claims}`),
  );
  const token = `${header}.${claims}.${bytesToBase64Url(new Uint8Array(signature))}`;
  cachedJwt = { token, exp: now + 50 * 60 };
  return token;
}

Deno.serve(async (request) => {
  if (request.method !== "POST") return new Response("Method not allowed", { status: 405 });
  const expected = Deno.env.get("PUSH_DISPATCH_SECRET");
  if (!expected || request.headers.get("x-push-secret") !== expected) {
    return new Response("Unauthorized", { status: 401 });
  }

  const payload = await request.json().catch(() => null) as {
    user_ids?: unknown;
    title?: unknown;
    body?: unknown;
    path?: unknown;
  } | null;
  const userIds = Array.isArray(payload?.user_ids)
    ? payload.user_ids.filter((id): id is string => typeof id === "string" && /^[0-9a-f-]{36}$/i.test(id))
    : [];
  const title = typeof payload?.title === "string" ? payload.title : "";
  const body = typeof payload?.body === "string" ? payload.body : "";
  const path = typeof payload?.path === "string" ? payload.path : "";
  if (!userIds.length || !title || !body) return Response.json({ sent: 0 });

  const jwt = await apnsJwt();
  const topic = Deno.env.get("APNS_BUNDLE_ID");
  const supabaseUrl = Deno.env.get("SUPABASE_URL");
  const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (!jwt || !topic || !supabaseUrl || !serviceKey) return Response.json({ sent: 0, skipped: "apns not configured" });

  const devicesResponse = await fetch(
    `${supabaseUrl}/rest/v1/push_devices?select=token,environment&user_id=in.(${userIds.join(",")})`,
    { headers: { apikey: serviceKey, Authorization: `Bearer ${serviceKey}` } },
  );
  if (!devicesResponse.ok) return Response.json({ sent: 0, error: "devices" }, { status: 502 });
  const devices = await devicesResponse.json() as { token: string; environment: string }[];

  let sent = 0;
  const stale: string[] = [];
  const failures: string[] = [];
  await Promise.all(devices.map(async (device) => {
    const host = device.environment === "production" ? "https://api.push.apple.com" : "https://api.sandbox.push.apple.com";
    const response = await fetch(`${host}/3/device/${device.token}`, {
      method: "POST",
      headers: {
        authorization: `bearer ${jwt}`,
        "apns-topic": topic,
        "apns-push-type": "alert",
        "apns-priority": "10",
      },
      body: JSON.stringify({
        aps: { alert: { title, body }, sound: "default" },
        path,
      }),
    });
    if (response.ok) sent += 1;
    else if (response.status === 410) stale.push(device.token);
    else {
      const detail = await response.json().catch(() => ({})) as { reason?: string };
      if (failures.length < 3) failures.push(`${response.status} ${detail.reason ?? "rejected"}`);
    }
  }));

  if (stale.length) {
    await fetch(`${supabaseUrl}/rest/v1/push_devices?token=in.(${stale.join(",")})`, {
      method: "DELETE",
      headers: { apikey: serviceKey, Authorization: `Bearer ${serviceKey}` },
    });
  }
  return Response.json({ sent, devices: devices.length, failures });
});
