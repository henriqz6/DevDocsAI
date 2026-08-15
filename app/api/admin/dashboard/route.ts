import { NextResponse } from "next/server";
import { currentUser } from "@/src/lib/auth";
import { prisma } from "@/src/lib/prisma";

export async function GET() {
  const user = await currentUser();
  if (!user?.active || user.role !== "ADMIN") return NextResponse.json({ error: "Acesso administrativo necessário." }, { status: 403 });
  const [users, spaces, documents, questions, feedback, errors, recent] = await Promise.all([
    prisma.user.count(), prisma.knowledgeSpace.count(), prisma.document.count(), prisma.usageLog.count({ where: { action: "QUESTION" } }), prisma.feedback.count(), prisma.document.count({ where: { status: "ERROR" } }), prisma.usageLog.findMany({ where: { action: "QUESTION" }, orderBy: { createdAt: "desc" }, take: 8, include: { user: { select: { name: true, email: true } } } }),
  ]);
  return NextResponse.json({ metrics: { users, spaces, documents, questions, feedback, errors }, recent });
}
