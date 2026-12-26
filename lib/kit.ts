import type { ProjectInput } from "./input.ts";

export interface LaunchKit {
  twitterThread: string[];
  launchPost: string;
  oneLiner: string;
  pitchSummary: string;
}

const POST_LENGTH = 260;

const endSentence = (text: string) => (/[.!?]$/.test(text) ? text : `${text}.`);

/** Cuts text at a word, so it never ends in the middle of one. */
function shorten(text: string, max: number): string {
  if (text.length <= max) return text;
  const cut = text.slice(0, max - 1);
  const space = cut.lastIndexOf(" ");
  return `${cut.slice(0, space > 0 ? space : cut.length).replace(/[,;:.\s]+$/, "")}…`;
}

/** Packs whole sentences into posts. A sentence too long for one post is split between words. */
export function toPosts(text: string, max = POST_LENGTH): string[] {
  const posts: string[] = [];
  let post = "";
  const add = (part: string) => {
    if (post && post.length + 1 + part.length > max) {
      posts.push(post);
      post = "";
    }
    post = post ? `${post} ${part}` : part;
  };
  for (const sentence of text.split(/(?<=[.!?])\s+/)) {
    if (sentence.length <= max) add(sentence);
    else for (const word of sentence.split(" ")) for (let i = 0; i < word.length; i += max) add(word.slice(i, i + max));
  }
  if (post) posts.push(post);
  return posts;
}

/** Lays the builder's own words out as launch copy. It adds no claims of its own. */
export function buildKit({ projectName, description, strategy, apy }: ProjectInput): LaunchKit {
  const about = endSentence(description.replace(/\s+/g, " "));
  const how = strategy && `How it works: ${endSentence(strategy)}`;
  const returns = apy && `Stated APY: ${apy}%. Returns can change and aren't guaranteed.`;
  const firstSentence = about.split(/(?<=[.!?])\s+/)[0];

  return {
    twitterThread: [
      `Meet ${projectName}. A short thread on what it is and who it's for. 🧵`,
      ...toPosts(about),
      how,
      returns,
      `Questions or feedback about ${projectName}? Reply here.`,
    ].filter(Boolean),
    launchPost: [`Introducing ${projectName} 🚀`, about, how, returns, "Tell us what you think."].filter(Boolean).join("\n\n"),
    oneLiner: shorten(`${projectName}: ${firstSentence}`, 140),
    pitchSummary: [`${projectName} in brief.`, about, how, returns].filter(Boolean).join(" "),
  };
}
