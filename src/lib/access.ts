import type { Role, SpaceRole } from "@prisma/client";
import { prisma } from "./prisma.ts";

const rank: Record<SpaceRole, number> = { READER: 1, EDITOR: 2, OWNER: 3 };

export async function requireSpaceAccess(spaceId: string, userId: string, globalRole: Role, minimum: SpaceRole = "READER") {
  if (globalRole === "ADMIN") return prisma.knowledgeSpace.findUnique({ where: { id: spaceId } });
  const member = await prisma.spaceMember.findUnique({ where: { spaceId_userId: { spaceId, userId } }, include: { space: true } });
  if (!member || rank[member.role] < rank[minimum]) return null;
  return member.space;
}
