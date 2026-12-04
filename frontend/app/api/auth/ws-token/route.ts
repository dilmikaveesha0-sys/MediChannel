import { cookies } from "next/headers";
import { NextResponse } from "next/server";

const BACKEND_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8080";
const COOKIE_NAME = "medichannel_token";

export async function GET() {
  const cookieStore = await cookies();
  const token = cookieStore.get(COOKIE_NAME)?.value;
  if (!token) {
    return NextResponse.json({ token: null }, { status: 401 });
  }

  try {
    const res = await fetch(`${BACKEND_URL}/api/auth/ws-ticket`, {
      method: "POST",
      headers: { Authorization: `Bearer ${token}` },
      cache: "no-store",
    });
    if (!res.ok) {
      return NextResponse.json({ token: null }, { status: 401 });
    }
    const data = await res.json();
    return NextResponse.json({ token: data.ticket }, { status: 200 });
  } catch {
    return NextResponse.json({ token: null }, { status: 502 });
  }
}
