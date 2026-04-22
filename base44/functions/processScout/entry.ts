import { createClientFromRequest } from 'npm:@base44/sdk@0.8.25';

const HOP_API_BASE = "http://176.193.70.176:8089";

Deno.serve(async (req) => {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me();
    if (!user) {
      return Response.json({ ok: false, error: "Unauthorized" }, { status: 401 });
    }

    const { scoutId, token } = await req.json();

    const headers = {};
    if (token) headers["Authorization"] = `Bearer ${token}`;

    const res = await fetch(`${HOP_API_BASE}/scouts/${scoutId}/process`, {
      method: "POST",
      headers,
      // No timeout — wait as long as the server needs
    });

    const contentType = res.headers.get("content-type") || "";
    let data;
    if (contentType.includes("application/json")) {
      data = await res.json();
    } else {
      data = await res.text();
    }

    return Response.json({ ok: res.ok, status: res.status, data });
  } catch (error) {
    return Response.json({ ok: false, error: error.message }, { status: 500 });
  }
});