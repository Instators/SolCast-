export interface ProjectInput {
  projectName: string;
  apy: string;
  strategy: string;
  description: string;
}

const text = (value: unknown) => (typeof value === "string" ? value.trim() : "");

/** Checks the form on the server. Returns the cleaned input or a message to show. */
export function readInput(body: unknown): { input: ProjectInput } | { error: string } {
  const raw = (body && typeof body === "object" ? body : {}) as Record<string, unknown>;
  const projectName = text(raw.projectName);
  const description = text(raw.description);
  const strategy = text(raw.strategy);
  const apy = text(raw.apy);

  if (!projectName || !description) return { error: "Project name and description are required." };
  if (projectName.length > 60) return { error: "Keep the project name under 60 characters." };
  if (description.length < 20) return { error: "Describe your project in at least 20 characters." };
  if (description.length > 1500) return { error: "Keep the description under 1,500 characters." };
  if (strategy.length > 200) return { error: "Keep the strategy under 200 characters." };
  if (apy && !/^\d{1,5}(\.\d{1,4})?$/.test(apy)) return { error: "Enter the APY as a number, such as 14.81." };
  return { input: { projectName, description, strategy, apy } };
}
