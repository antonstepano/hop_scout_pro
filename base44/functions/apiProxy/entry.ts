import { createClientFromRequest } from 'npm:@base44/sdk@0.8.25';

const HOP_API_BASE = "http://176.193.70.176:8089";

Deno.serve(async (req) => {
  try {
    const body = await req.json();
    const {
      path,
      method = "GET",
      data,
      headers: extraHeaders = {},
      isFormData = false,
      formFields = null,
      files = null,
    } = body;

    const url = `${HOP_API_BASE}${path}`;

    const fetchOptions = {
      method,
      headers: { ...extraHeaders },
    };

    if (files && files.length > 0) {
      // Multipart file upload — reconstruct FormData from base64
      const form = new FormData();
      for (const file of files) {
        const bytes = Uint8Array.from(atob(file.data), (c) => c.charCodeAt(0));
        const blob = new Blob([bytes], { type: file.type });
        form.append("files", blob, file.name);
      }
      fetchOptions.body = form;
      // Do NOT set Content-Type — browser/fetch sets it with boundary automatically
    } else if (data && !isFormData) {
      fetchOptions.headers["Content-Type"] = "application/json";
      fetchOptions.body = JSON.stringify(data);
    } else if (isFormData && formFields) {
      // URL-encoded form data (for login)
      const form = new URLSearchParams();
      for (const [k, v] of Object.entries(formFields)) {
        form.append(k, v);
      }
      fetchOptions.headers["Content-Type"] = "application/x-www-form-urlencoded";
      fetchOptions.body = form.toString();
    }

    const res = await fetch(url, fetchOptions);

    const contentType = res.headers.get("content-type") || "";
    let responseData;
    if (contentType.includes("application/json")) {
      responseData = await res.json();
    } else {
      responseData = await res.text();
    }

    return Response.json(
      { ok: res.ok, status: res.status, data: responseData },
      { status: 200 }
    );
  } catch (error) {
    return Response.json({ ok: false, error: error.message }, { status: 500 });
  }
});