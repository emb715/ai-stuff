// SKETCH MOCK. Anything goes here: invented fields, client-side joins, magic
// sorts. Only labs may import this file (enforced by lint). To use the idea
// in a feature, promote it: server-honest handlers plus a draft contract change.
export const sketch = true;

export type BoardCard = {
  id: string;
  title: string;
  column: "todo" | "doing" | "done";
  // Invented: the contract has no assignee avatars or "heat" score yet.
  assigneeInitials: string;
  heat: number;
};

export const boardCards: BoardCard[] = [
  { id: "c1", title: "Nightly platform-web 1", column: "todo", assigneeInitials: "AO", heat: 0.9 },
  { id: "c2", title: "Audit billing-service 2", column: "doing", assigneeInitials: "DL", heat: 0.4 },
  { id: "c3", title: "Release mobile 3", column: "done", assigneeInitials: "HN", heat: 0.1 },
];
