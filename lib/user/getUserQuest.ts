import { db } from "@/prisma/db";

export const getUserQuest = async (userId: string, questId: string) =>
  db.orm.public.Quest.include("steps", (step) =>
    step.orderBy((step) => step.index.asc()),
  )
    .where({
      id: questId,
      user_id: userId,
    })
    .first();
