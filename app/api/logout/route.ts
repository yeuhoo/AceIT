import { logout } from "@/lib/actions/auth.action";
import { NextResponse } from "next/server";

export async function GET(request: Request) {
  await logout();
  const origin = new URL(request.url).origin;
  return NextResponse.redirect(`${origin}/sign-in`, { status: 302 });
} 
 