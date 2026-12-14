/** Reads a JSON response without throwing when the body is not JSON. */
export async function readJson(response: Response): Promise<any> {
  try {
    return await response.json();
  } catch {
    return {};
  }
}

export function errorFrom(response: Response, data: any, fallback: string): string {
  if (typeof data?.error === "string") return data.error;
  if (response.status === 413) return "The file is too large for the server. The limit is 4 MB.";
  return `${fallback} (status ${response.status}).`;
}
