import { db } from "@/prisma/db";

export const getUserQuests = async (userId: string) =>
  db.orm.public.Quest.include("steps", (step) =>
    step.orderBy((step) => step.index.asc()),
  )
    .where({
      user_id: userId,
    })
    .orderBy((q) => q.index.asc())
    .all();
