import { createClientFromRequest } from 'npm:@base44/sdk@0.8.25';

const HOP_API_BASE = "http://176.193.70.176:8089";

// Universal proxy: fetches JSON or binary from the hop server
Deno.serve(async (req) => {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me();
    if (!user) {
      return Response.json({ ok: false, error: "Unauthorized" }, { status: 401 });
    }

    const { path, token, method = "POST", postBody = null } = await req.json();

    const headers = {};
    if (token) headers["Authorization"] = `Bearer ${token}`;

    const fetchOptions = { method, headers };
    if (method === "POST" && postBody !== null) {
      headers["Content-Type"] = "application/json";
      fetchOptions.body = JSON.stringify(postBody);
    }

    const res = await fetch(`${HOP_API_BASE}${path}`, fetchOptions);

    if (!res.ok) {
      const text = await res.text();
      return Response.json({ ok: false, status: res.status, error: text });
    }

    const contentType = res.headers.get("content-type") || "";

    if (contentType.includes("application/json")) {
      const data = await res.json();
      return Response.json({ ok: true, type: "json", data });
    } else {
      // Binary (PDF, image, HTML, ZIP, etc.) — return as base64
      const buffer = await res.arrayBuffer();
      const bytes = new Uint8Array(buffer);
      let binary = "";
      for (let i = 0; i < bytes.byteLength; i++) {
        binary += String.fromCharCode(bytes[i]);
      }
      const base64 = btoa(binary);
      return Response.json({ ok: true, type: "binary", contentType, base64 });
    }
  } catch (error) {
    return Response.json({ ok: false, error: error.message }, { status: 500 });
  }
});