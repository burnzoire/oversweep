const whereQuestion = /^(?:(?:what|which) page (?:am i (?:on|reading|looking at)|is this)|what(?:['’]s| is) this page|where am i|what am i (?:looking at|reading))(?: right now| now)?[\s?.!]*$/i;

export function wherePageReply(message, heading) {
  if (!whereQuestion.test(message.trim())) return undefined;
  return heading ? `You’re on the “${heading}” page.` : "You’re on the Oversweep home page.";
}
