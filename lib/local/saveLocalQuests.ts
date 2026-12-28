import { QuestWithSteps } from "@/lib/user/getUserQuest";

export const saveLocalQuests = (quests: QuestWithSteps[]) => {
  localStorage.setItem("quests", JSON.stringify(quests));
  window.dispatchEvent(new Event("local-storage"));
};
