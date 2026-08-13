import { Inngest } from "inngest";

export const inngest = new Inngest({
  id: "reachflow",
  name: "ReachFlow",
  eventKey: process.env.INNGEST_EVENT_KEY,
});
