import test from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { EventEmitter } from "node:events";
import { stripVTControlCharacters } from "node:util";
import markdownIt from "markdown-it";
import plugin from "../index.js";

const PREFIX = "[markdown-it-scrolltable]";
const GOOD = "a | b\n--- | ---\n1 | 2";
const OTHER = "<table><tr><td>x</td></tr></table>";

function setup(t, { config = {}, options } = {}) {
  const messages = [];
  for (const method of ["log", "warn", "error"]) {
    t.mock.method(console, method, (...texts) =>
      messages.push(`${method}: ${stripVTControlCharacters(texts.join(" "))}`),
    );
  }
  const eleventyConfig = Object.assign(new EventEmitter(), config);
  // Eleventy makes a new markdown instance for every build
  const build = (...pages) => {
    messages.length = 0;
    eleventyConfig.emit("eleventy.before");
    const md = markdownIt({ html: true }).use(plugin, {
      eleventyConfig,
      ...options,
    });
    for (const [inputPath, ...sources] of pages) {
      md.render(sources.join("\n\n"), { page: { inputPath } });
    }
    eleventyConfig.emit("eleventy.after");
    return messages.join("\n");
  };
  return { build, messages, eleventyConfig };
}

test("summarizes a build once, also after many builds", (t) => {
  const { build, eleventyConfig } = setup(t);
  assert.equal(build(["a.md", "text"]), "");
  for (let i = 0; i < 30; i++) {
    assert.equal(build(["a.md", GOOD]), `log: ${PREFIX} 1 table wrapped`);
  }
  assert.equal(eleventyConfig.listenerCount("eleventy.after"), 1);
  assert.equal(
    build(["a.md", GOOD, OTHER], ["b.md", GOOD], ["a.md", GOOD]),
    `log: ${PREFIX} 3 tables wrapped`,
  );
});

test("shows nothing when Eleventy is quiet", (t) => {
  const { build } = setup(t, { config: { logger: { isVerbose: false } } });
  assert.equal(build(["a.md", GOOD]), "");
});

test("counts content without a file only if it is not part of a file", (t) => {
  const { build } = setup(t);
  assert.equal(
    build([undefined, GOOD], ["a.md", GOOD]),
    `log: ${PREFIX} 1 table wrapped`,
  );
  assert.equal(
    build([undefined, OTHER], ["a.md", GOOD]),
    `log: ${PREFIX} 2 tables wrapped`,
  );
});

test("summarizes again after the configuration was reset", (t) => {
  const { build, eleventyConfig } = setup(t);
  build(["a.md", GOOD]);
  eleventyConfig.emit("eleventy.reset");
  eleventyConfig.removeAllListeners();
  assert.equal(build(["a.md", GOOD]), `log: ${PREFIX} 1 table wrapped`);
});

test("shows nothing without options, and details with verbose", (t) => {
  const { build, messages } = setup(t, { options: { verbose: true } });
  markdownIt({ html: true }).use(plugin).render(GOOD);
  assert.deepEqual(messages, []);
  const log = build(["a.md", GOOD]);
  assert.ok(log.includes(`log: ${PREFIX} Table 1 is wrapped in a.md\n`), log);
  assert.doesNotMatch(log, /eleventyConfig/);
});

test("only uses colors when they are wanted", () => {
  const script = `
    import * as log from ${JSON.stringify(new URL("../log.js", import.meta.url).href)};
    log.createLog({ name: "x", verbose: true }).detail("text");
  `;
  const run = (env) =>
    execFileSync(process.execPath, ["--input-type=module", "--eval", script], {
      encoding: "utf8",
      env: { PATH: process.env.PATH, ...env },
    });
  assert.equal(run({}), "[x] text\n");
  assert.equal(run({ FORCE_COLOR: "1" }), "\x1b[1m[x]\x1b[22m text\n");
});

test("shows what is done in green", () => {
  const script = `
    import { EventEmitter } from "node:events";
    import * as plugin from ${JSON.stringify(new URL("../log.js", import.meta.url).href)};
    const eleventyConfig = new EventEmitter();
    const log = plugin.createLog({ name: "x", one: "box", many: "boxes", verb: "drawn", eleventyConfig });
    log.add({ file: "a.md", source: "s", label: "l" });
    eleventyConfig.emit("eleventy.after");
  `;
  const output = execFileSync(
    process.execPath,
    ["--input-type=module", "--eval", script],
    { encoding: "utf8", env: { PATH: process.env.PATH, FORCE_COLOR: "1" } },
  );
  assert.equal(output, "\x1b[1m[x]\x1b[22m \x1b[32m1 box drawn\x1b[39m\n");
});
