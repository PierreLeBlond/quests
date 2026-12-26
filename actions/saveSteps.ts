"use server";

import { getUser } from "@/lib/getUser";
import { safeAction } from "@/lib/safeAction";
import { questInputSchema } from "@/lib/schema/questInputSchema";
import { getUserQuest } from "@/lib/user/getUserQuest";
import { db } from "@/prisma/db";
import { Step } from "@/types/Step";
import { revalidatePath } from "next/cache";

export const saveSteps = safeAction
  .schema(questInputSchema)
  .action(async ({ parsedInput: questInput }) => {
    const user = await getUser();

    if (!user) {
      throw new Error("User not found");
    }

    const steps = await db.orm.public.Step.where((s) =>
      s.quest_id.eq(questInput.id),
    ).all();

    const createStepsInputs = questInput.steps.filter(
      (stepInput) => !stepInput.id,
    );

    const updateStepsInputs = questInput.steps.filter((stepInput) => {
      const oldStep = steps.find((step) => step.id === stepInput.id);
      return (
        oldStep &&
        (stepInput.description !== oldStep.description ||
          stepInput.done !== oldStep.done ||
          stepInput.index !== oldStep.index)
      );
    }) as {
      description: string;
      done: boolean;
      index: number;
      id: string;
    }[];

    const deleteStepsIds = steps
      .filter(
        (step: Step) =>
          !questInput.steps.find((stepInput) => stepInput.id === step.id),
      )
      .map((step) => step.id);

    await Promise.all([
      db.orm.public.Step.where((s) => s.id.in(deleteStepsIds)).deleteAll(),
      ...updateStepsInputs.map((stepInput) =>
        db.orm.public.Step.where({
          id: stepInput.id,
        }).updateFirst({
          description: stepInput.description,
          done: stepInput.done,
          index: stepInput.index,
        }),
      ),
      ...createStepsInputs.map(async (stepInput) =>
        db.orm.public.Step.create({
          ...stepInput,
          quest_id: questInput.id,
        }),
      ),
    ]);

    revalidatePath("/");

    return getUserQuest(user.id, questInput.id);
  });

export type SaveStepsAction = typeof saveSteps;
