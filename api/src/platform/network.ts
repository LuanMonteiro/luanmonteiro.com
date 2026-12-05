export function requestIp(request: Request): string {
  const direct = request.headers.get("CF-Connecting-IP")?.trim();
  if (direct) return direct;
  return "unknown";
}
