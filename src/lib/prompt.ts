export interface PromptParts {
  role: string;
  task: string;
  context: string;
  output: string;
}

/** Every AI request is written as role, task, context and expected output. */
export function buildPrompt(p: PromptParts): string {
  return [
    `ROLE\n${p.role}`,
    `TASK\n${p.task}`,
    `CONTEXT\n${p.context || "None provided."}`,
    `EXPECTED OUTPUT\n${p.output}`,
  ].join("\n\n");
}
