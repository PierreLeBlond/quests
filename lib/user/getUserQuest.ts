import prisma from "@/prisma/prisma";

export const getUserQuest = async (userId: string, questId: string) =>
  prisma.quest.findUniqueOrThrow({
    where: {
      id: questId,
      user: {
        id: userId,
      },
    },
    include: {
      steps: {
        orderBy: {
          index: "asc",
        },
      },
    },
  });
