import { cookies } from "next/headers";
import { NextRequest, NextResponse } from "next/server";

const BACKEND_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8080";
const COOKIE_NAME = "medichannel_token";
const SAFE_SEGMENT = /^[a-zA-Z0-9_-]+$/;
const ALLOWED_PREFIXES = new Set([
  "patient",
  "doctor",
  "manager",
  "admin",
  "chat",
  "auth",
]);

function isSameOrigin(req: NextRequest): boolean {
  const origin = req.headers.get("origin");
  if (!origin) return true;
  const host = req.headers.get("host");
  if (!host) return false;
  try {
    return new URL(origin).host === host;
  } catch {
    return false;
  }
}

async function handleProxy(
  req: NextRequest,
  context: { params: Promise<{ path: string[] }> }
) {
  const method = req.method.toUpperCase();
  if (method !== "GET" && method !== "HEAD" && !isSameOrigin(req)) {
    return NextResponse.json({ message: "Cross-origin request blocked" }, { status: 403 });
  }

  const { path } = await context.params;
  if (!path || path.length === 0 || !ALLOWED_PREFIXES.has(path[0])) {
    return NextResponse.json({ message: "Forbidden proxy path" }, { status: 403 });
  }

  for (const segment of path) {
    if (!SAFE_SEGMENT.test(segment)) {
      return NextResponse.json({ message: "Invalid path segment" }, { status: 400 });
    }
  }

  if (path[0] === "auth" && (path[1] === "login" || path[1] === "register")) {
    return NextResponse.json({ message: "Use /api/auth/* endpoints" }, { status: 403 });
  }

  const cookieStore = await cookies();
  const token = cookieStore.get(COOKIE_NAME)?.value;

  const targetUrl = new URL(`${BACKEND_URL}/api/${path.join("/")}`);
  req.nextUrl.searchParams.forEach((value, key) => {
    targetUrl.searchParams.append(key, value);
  });

  const headers: Record<string, string> = {
    "Content-Type": "application/json",
  };
  if (token) {
    headers["Authorization"] = `Bearer ${token}`;
  }

  const body =
    method !== "GET" && method !== "HEAD" ? await req.text() : undefined;

  try {
    const res = await fetch(targetUrl.toString(), {
      method,
      headers,
      body: body && body.length > 0 ? body : undefined,
      cache: "no-store",
    });

    if (res.status === 204) {
      return new NextResponse(null, { status: 204 });
    }

    const text = await res.text();
    let json: unknown = {};
    try {
      json = text ? JSON.parse(text) : {};
    } catch {
      json = { message: text };
    }

    return NextResponse.json(json, { status: res.status });
  } catch {
    return NextResponse.json(
      { message: "Backend API is currently unavailable" },
      { status: 502 }
    );
  }
}

export const GET = handleProxy;
export const POST = handleProxy;
export const PUT = handleProxy;
export const PATCH = handleProxy;
export const DELETE = handleProxy;
