import { base44 } from "@/api/base44Client";

const API_BASE = "http://176.193.70.176:8089";

export { API_BASE };

export function getToken() {
  return localStorage.getItem("hop_doctor_token");
}

export function setToken(token) {
  localStorage.setItem("hop_doctor_token", token);
}

export function clearToken() {
  localStorage.removeItem("hop_doctor_token");
}

// All requests go through the proxy backend function to avoid Mixed Content issues
async function proxyRequest(path, { method = "GET", data, headers = {}, isFormData = false, formFields = null } = {}) {
  const token = getToken();
  const authHeaders = token ? { Authorization: `Bearer ${token}` } : {};

  const response = await base44.functions.invoke("apiProxy", {
    path,
    method,
    data,
    headers: { ...authHeaders, ...headers },
    isFormData,
    formFields,
  });

  const result = response.data;

  if (!result.ok) {
    let errorMsg = `Ошибка ${result.status}`;
    if (result.data) {
      errorMsg = result.data.detail || result.data.message || JSON.stringify(result.data);
    }
    throw new Error(errorMsg);
  }

  return result.data;
}

export async function apiRequest(path, options = {}) {
  const { body, method = "GET", headers = {} } = options;
  return proxyRequest(path, { method, data: body, headers });
}

export async function uploadWithProgress(path, formData, onProgress) {
  // Encode files as base64 and route through the proxy to avoid Mixed Content
  const files = formData.getAll("files");
  const encodedFiles = await Promise.all(
    files.map((file) =>
      new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => {
          const base64 = reader.result.split(",")[1];
          resolve({ name: file.name, type: file.type, data: base64 });
        };
        reader.onerror = reject;
        reader.readAsDataURL(file);
      })
    )
  );

  // Simulate progress during encoding
  if (onProgress) onProgress(20);

  const token = getToken();
  const authHeaders = token ? { Authorization: `Bearer ${token}` } : {};

  const response = await base44.functions.invoke("apiProxy", {
    path,
    method: "POST",
    headers: authHeaders,
    files: encodedFiles,
  });

  if (onProgress) onProgress(100);

  const result = response.data;
  if (!result.ok) {
    const msg = result.data?.detail || result.data?.message || JSON.stringify(result.data) || `Ошибка ${result.status}`;
    throw new Error(msg);
  }

  return result.data;
}

export function getMediaUrl(path) {
  return `${API_BASE}${path}`;
}