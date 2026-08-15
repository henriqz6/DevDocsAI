import { unlink } from "node:fs/promises";
import path from "node:path";
import { NextResponse } from "next/server";
import { currentUser } from "@/src/lib/auth";
import { requireSpaceAccess } from "@/src/lib/access";
import { prisma } from "@/src/lib/prisma";

export async function DELETE(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await currentUser(); const { id } = await params;
  if (!user?.active) return NextResponse.json({ error: "Não autenticado." }, { status: 401 });
  const document = await prisma.document.findUnique({ where: { id } });
  if (!document || !(await requireSpaceAccess(document.spaceId, user.id, user.role, "EDITOR"))) return NextResponse.json({ error: "Sem acesso." }, { status: 403 });
  await prisma.document.delete({ where: { id } });
  try { await unlink(path.join(process.cwd(), "uploads", document.storedName)); } catch { /* arquivo já ausente */ }
  return NextResponse.json({ ok: true });
}
