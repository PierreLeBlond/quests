import { QuestWithSteps } from "@/lib/user/getUserQuest";

export const getLocalQuests = (): QuestWithSteps[] => {
  const serializedQuests = localStorage.getItem("quests");
  return serializedQuests
    ? JSON.parse(serializedQuests).sort(
        (a: QuestWithSteps, b: QuestWithSteps) => a.index - b.index,
      )
    : [];
};
