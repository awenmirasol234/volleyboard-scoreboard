export const api = async <T,>(url: string, options?: RequestInit): Promise<T> => {
  const isFormData = options?.body instanceof FormData;
  const hasBody = options?.body !== undefined && options.body !== null;
  const headers = { ...(!isFormData && hasBody ? { 'Content-Type': 'application/json' } : {}), ...options?.headers };
  const response = await fetch(url, { ...options, headers });
  const data = await response.json();
  if (!response.ok) throw new Error(data.error ?? 'Request failed');
  return data as T;
};
