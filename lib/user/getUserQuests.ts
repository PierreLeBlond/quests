import prisma from "@/prisma/prisma";

export const getUserQuests = async (userId: string) =>
  prisma.quest.findMany({
    where: {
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
    orderBy: {
      index: "asc",
    },
  });
