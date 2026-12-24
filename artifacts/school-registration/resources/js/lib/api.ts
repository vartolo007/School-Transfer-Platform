export class ApiError extends Error {
  constructor(message: string, public status: number, public details: string[] = []) {
    super(message);
  }
}

export const tokenStore = {
  get: () => sessionStorage.getItem('token'),
  set: (token: string) => sessionStorage.setItem('token', token),
  clear: () => sessionStorage.removeItem('token'),
};

async function send(path: string, options: { method?: string; body?: unknown } = {}): Promise<Response> {
  const headers: Record<string, string> = { Accept: 'application/json' };
  const token = tokenStore.get();
  if (token) headers.Authorization = `Bearer ${token}`;

  let body: BodyInit | undefined;
  if (options.body instanceof FormData) {
    body = options.body;
  } else if (options.body !== undefined) {
    headers['Content-Type'] = 'application/json';
    body = JSON.stringify(options.body);
  }

  let response: Response;
  try {
    response = await fetch(`/api${path}`, { method: options.method ?? 'GET', headers, body });
  } catch {
    throw new ApiError('تعذر الاتصال بالخادم', 0);
  }

  if (response.status === 401) {
    tokenStore.clear();
    if (window.location.pathname !== '/login') window.location.replace('/login');
  }

  if (!response.ok) {
    const data = await response.json().catch(() => null);
    const fallback = 'حدث خطأ، حاول مرة أخرى';
    const message = response.status >= 500 || !data?.message ? fallback : data.message;
    const details = data?.errors ? (Object.values(data.errors).flat() as string[]) : [];
    throw new ApiError(message, response.status, details);
  }

  return response;
}

export async function api<T>(path: string, options?: { method?: string; body?: unknown }): Promise<T> {
  const response = await send(path, options);
  return (response.status === 204 ? undefined : await response.json()) as T;
}

/** Documents need the bearer header, so they are fetched and opened as a blob. */
export async function openDocument(url: string): Promise<void> {
  // Open the tab during the click, otherwise the popup blocker stops it.
  const tab = window.open('', '_blank');
  try {
    const blob = await (await send(url.replace(/^\/api/, ''))).blob();
    const blobUrl = URL.createObjectURL(blob);
    if (tab) {
      tab.location.href = blobUrl;
    } else {
      const link = document.createElement('a');
      link.href = blobUrl;
      link.download = 'document';
      link.click();
    }
    setTimeout(() => URL.revokeObjectURL(blobUrl), 60_000);
  } catch (error) {
    tab?.close();
    throw error;
  }
}
