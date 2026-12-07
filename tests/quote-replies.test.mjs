import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { test } from "node:test";
import { parse } from "yaml";
import { quoteReply, quoteTable } from "../src/scripts/quote-replies.mjs";

const folder = new URL("../content/encyclopedia/pop-culture/", import.meta.url);
const films = readdirSync(folder).map((file) => parse(readFileSync(new URL(file, folder), "utf8").split(/^---\r?$/m)[1]));
const table = quoteTable(films.flatMap((film) => film.quotes));

test("famous lines get their comeback however they are typed", () => {
  for (const [message, reply] of [
    ["requesting fly-by", "Negative, Ghostrider. The pattern is full."],
    ["Requesting permission for fly by", "Negative, Ghostrider. The pattern is full."],
    ["Tower, this is Ghost Rider requesting a flyby!", "Negative, Ghostrider. The pattern is full."],
    ["You can be my wingman anytime", "Bullshit! You can be mine."],
    ["surely you cant be serious?", "I am serious. And don’t call me Shirley."],
    ["I feel the need...", "…the need for speed!"],
    ["your ego is writing checks", "…your body can’t cash."],
  ]) assert.equal(quoteReply(table, message), reply, message);
});

test("questions that mention a line are still searched", () => {
  for (const message of ["Who said you can be my wingman any time?", "How do I request a fly-by at Nellis?", "constructor", "?"])
    assert.equal(quoteReply(table, message), undefined, message);
});

test("every film has quotes, cited to its own sources", () => {
  for (const film of films) {
    assert.ok(film.quotes.length);
    const sources = new Set(film.sources.map((source) => source.n));
    for (const quote of film.quotes) for (const cite of [quote.cite, quote.reply?.cite ?? quote.cite]) assert.ok(sources.has(cite), quote.line);
  }
});

test("two films cannot claim the same line with different replies", () => {
  assert.throws(() => quoteTable([{ line: "Roger", answer: "a" }, { line: "roger!", answer: "b" }]));
});
