"use server";

import { getUser } from "@/lib/getUser";
import { safeAction } from "@/lib/safeAction";
import { questsInputsSchema } from "@/lib/schema/questsInputsSchema";
import { getUserQuests } from "@/lib/user/getUserQuests";
import { db } from "@/prisma/db";
import { revalidatePath } from "next/cache";

export const saveQuests = safeAction
  .schema(questsInputsSchema)
  .action(async ({ parsedInput: questsInputs }) => {
    const user = await getUser();

    if (!user) {
      throw new Error("User not found");
    }

    const quests = await db.orm.public.Quest.where((q) =>
      q.user_id.eq(user.id),
    ).all();

    const createQuestsInputs = questsInputs.filter(
      (questInput) => !questInput.id,
    );

    const updateQuestsInputs = questsInputs.filter((questInput) => {
      const oldQuest = quests.find((quest) => quest.id === questInput.id);
      return (
        oldQuest &&
        (questInput.name !== oldQuest.name ||
          questInput.index !== oldQuest.index)
      );
    }) as { name: string; index: number; id: string }[];

    const deleteQuestsIds = quests
      .filter(
        (quest) =>
          !questsInputs.find((questInput) => questInput.id === quest.id),
      )
      .map((quest) => quest.id);

    await Promise.all([
      db.orm.public.Quest.where((q) => q.id.in(deleteQuestsIds)).deleteAll(),
      ...updateQuestsInputs.map((updateQuestInput) =>
        db.orm.public.Quest.where({
          id: updateQuestInput.id,
        }).updateFirst({
          index: updateQuestInput.index,
          name: updateQuestInput.name,
        }),
      ),
      ...createQuestsInputs.map(async (questInput) =>
        db.orm.public.Quest.create({
          name: questInput.name,
          index: questInput.index,
          user_id: user.id,
        }),
      ),
    ]);

    revalidatePath("/");

    return getUserQuests(user.id);
  });

export type SaveQuestsAction = typeof saveQuests;
