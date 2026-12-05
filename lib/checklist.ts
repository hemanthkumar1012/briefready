export const decisions = [
  [
    "client",
    "Client / context",
    "Client / context",
    "Who is the client and what context should we know?",
    "medium",
  ],
  [
    "deliverable",
    "What is being built",
    "Deliverable",
    "What exactly do you need built: a website, an app, a store or something else?",
    "high",
  ],
  [
    "pages",
    "Pages or screens",
    "Pages / screens",
    "Which pages or screens do you need, for example Home, About, Services and Contact?",
    "high",
  ],
  [
    "features",
    "Key features",
    "Key features",
    "What must visitors or users be able to do?",
    "high",
  ],
  ["deadline", "Deadline", "Deadline", "What is the latest date this must go live?", "high"],
  ["budget", "Budget", "Budget", "What budget range do you have in mind?", "high"],
  ["content", "Content owner", "Content", "Who will provide the text, images and logo?", "medium"],
  [
    "approval",
    "Definition of done",
    "Done when",
    "Who approves the final work, and how many rounds of changes are included?",
    "medium",
  ],
  [
    "style",
    "Design direction",
    "Design / style",
    "Could you share two or three websites or apps you like?",
    "low",
  ],
  [
    "hosting",
    "Domain and hosting",
    "Domain and hosting",
    "Do you already have a domain name and hosting?",
    "low",
  ],
  [
    "support",
    "Support after launch",
    "Support",
    "Will you need updates or support after launch?",
    "low",
  ],
] as const;
export type Decision = (typeof decisions)[number];
export const decision = (x: string | null) => decisions.find((d) => d[0] === x);
