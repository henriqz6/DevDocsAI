import { NextResponse } from "next/server";
import { currentUser } from "@/src/lib/auth";

export async function GET() {
  const user = await currentUser();
  return user?.active ? NextResponse.json({ user }) : NextResponse.json({ error: "Não autenticado." }, { status: 401 });
}
