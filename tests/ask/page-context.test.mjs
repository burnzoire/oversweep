import assert from "node:assert/strict";
import { test } from "node:test";
import { wherePageReply } from "../../src/scripts/ask-page.mjs";
import { createHandler } from "../../workers/ask-oversweep/handler.mjs";

const catalogueAnswer = "Aircraft manuals: F-16C Viper (in progress).";
const handle = createHandler({
  "/manual/": { title: "Oversweep manuals", text: catalogueAnswer, catalogueAnswer },
  "/manual/navigation/charts/": { title: "Aeronautical charts", text: "Charts show terrain, airspace and navaids." },
  "/manual/navigation/charts/#scale": { title: "Aeronautical charts · Scale", text: "A larger scale shows more detail." },
  "/encyclopedia/aircraft/f-15/": { title: "F-15 Eagle", text: "A twin-engine fighter." },
  "/encyclopedia/ordnance/aim-120/": { title: "AIM-120 AMRAAM", text: "An air-to-air missile." },
  "/encyclopedia/aircraft/mig-29/": { title: "MiG-29 Fulcrum", text: "A twin-engine fighter." },
});
async function ask(body, env = {}) {
  const response = await handle(new Request("https://worker.example/ask", {
    method: "POST", body: JSON.stringify({ history: [], topic: [], ids: [], ...body }),
  }), env);
  return response.json();
}
async function modelInput(body) {
  let input;
  await ask(body, { AI: { async run(_model, options) {
    input = JSON.parse(options.messages[1].content);
    return { response: '{"answer":"Answer","sources":[1]}' };
  } } });
  return input;
}

test("questions about the manual collection are answered from the catalogue without inference", async () => {
  for (const question of ["what aircraft manuals do you have?", "Which manuals are there?", "Do you have a Hornet manual?", "Is there a manual for the F/A-18?", "What aircraft do you cover?", "what aircraft are covered?", "which aircraft have manuals?", "what aircraft do you have manuals for?", "are there manuals for other aircraft?", "Do you have a manual for it?"]) {
    const reply = await ask({ question });
    assert.equal(reply.answer, catalogueAnswer, question);
    assert.deepEqual(reply.ids, ["/manual/"]);
  }
  for (const question of [
    "What do the flight manuals say about charts?", "Is there a manual for landing gear extension?",
    "Is there a manual for emergency gear extension on the F-16?", "Is there a way to select manual?", "Do you have to go manual?", "Have you got to be in manual?",
    "Are there any switches for manual?", "Are there manuals on how to trim?",
    "What do I do if there are no flight manuals on board?",
  ]) {
    const input = await modelInput({ question });
    assert.ok(input, question);
  }
});

test("questions about the current page are answered from that page", async () => {
  for (const question of ["Summarise this page", "Summarize the page", "What is this article about?", "How big is it?"]) {
    const input = await modelInput({ question, page: "/manual/navigation/charts/" });
    assert.equal(input.currentPage, "Aeronautical charts", question);
    assert.equal(input.passages[0].title, "Aeronautical charts", question);
  }
});

test("this aircraft means the record being read, not the aircraft index", async () => {
  const input = await modelInput({ question: "How fast is this aircraft?", page: "/encyclopedia/aircraft/f-15/" });
  assert.equal(input.passages[0].title, "F-15 Eagle");
});

test("the page does not take over ordinary questions", async () => {
  for (const question of ["Is it possible to see terrain on charts at night?", "How do I know that I am on glideslope?"]) {
    const input = await modelInput({ question, page: "/encyclopedia/aircraft/f-15/" });
    assert.equal(input?.subject, undefined, question);
  }
});

test("this aircraft keeps a second named aircraft and works mid-conversation", async () => {
  const page = "/encyclopedia/aircraft/f-15/";
  const compared = await modelInput({ question: "Is this jet faster than the MiG-29?", page });
  assert.equal(compared.subject, "F-15 Eagle and MiG-29 Fulcrum");
  const history = [{ role: "user", content: "What is a chart?" }, { role: "assistant", content: "A map." }];
  assert.equal((await modelInput({ question: "How fast is this aircraft?", page, history })).subject, "F-15 Eagle");
});

test("this missile on an aircraft page keeps the missile being discussed", async () => {
  const history = [{ role: "user", content: "Tell me about the AIM-120" }, { role: "assistant", content: "A missile." }];
  const topic = ["/encyclopedia/ordnance/aim-120/"];
  const page = "/encyclopedia/aircraft/f-15/";
  assert.equal((await modelInput({ question: "What is the range of this missile?", page, history, topic })).subject, "AIM-120 AMRAAM");
  assert.equal((await modelInput({ question: "Can this aircraft carry it?", page, history, topic })).subject, "F-15 Eagle and AIM-120 AMRAAM");
});

test("a named subject wins over the current page", async () => {
  const input = await modelInput({ question: "Tell me about the F-15 Eagle", page: "/manual/navigation/charts/" });
  assert.equal(input.passages[0].title, "F-15 Eagle");
});

test("which page am I on is answered from the page heading", () => {
  assert.equal(wherePageReply("what page am I on?", "Aeronautical charts"), "You’re on the “Aeronautical charts” page.");
  assert.equal(wherePageReply("Where am I", undefined), "You’re on the Oversweep home page.");
  assert.equal(wherePageReply("Where am I allowed to taxi?", "Charts"), undefined);
});
