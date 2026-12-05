const FORBIDDEN_KEYS = ["email", "ip", "token", "reader", "authorization", "password", "recipient", "hmac"];

export function record(event: string, fields: Record<string, string | number | boolean> = {}): void {
  for (const key of Object.keys(fields)) {
    const normalized = key.toLowerCase();
    if (FORBIDDEN_KEYS.some((forbidden) => normalized.includes(forbidden))) {
      throw new Error("Forbidden log field.");
    }
  }
  console.log(JSON.stringify({ event, ...fields }));
}
