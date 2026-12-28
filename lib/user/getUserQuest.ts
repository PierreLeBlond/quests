import { db } from "@/prisma/db";
import { ResultType } from "@prisma/orm-framework/components/runtime";

const questWithSteps = (userId: string, questId: string) =>
  db.orm.public.Quest.include("steps", (step) =>
    step.orderBy((step) => step.index.asc()),
  ).where({
    id: questId,
    user_id: userId,
  });

export const getUserQuest = async (userId: string, questId: string) =>
  questWithSteps(userId, questId).first();

export type QuestWithSteps = ResultType<ReturnType<typeof questWithSteps>>;
