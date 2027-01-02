import test from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import markdownIt from "markdown-it";
import markdownIt13 from "markdown-it-13";
import markdownIt14 from "markdown-it-14";
import plugin from "../index.js";

const OPEN = '<div class="scroll-table" style="overflow-x:auto;" tabindex="0">';
const CLOSE = "</div>";
const MARKDOWN_TABLE = "a | b\n--- | ---\n1 | 2\n";
const HTML_TABLE = "<table><tr><td>x</td></tr></table>";

const render = (markdown, options) =>
  markdownIt({ html: true }).use(plugin, options).render(markdown);
const plain = (markdown) => markdownIt({ html: true }).render(markdown);
const count = (html, text) => html.split(text).length - 1;
// everything besides the wrappers has to be the same as without the plugin
const assertOnlyWrapped = (markdown, wrappers) => {
  const html = render(markdown);
  assert.equal(count(html, OPEN), wrappers);
  assert.equal(count(html, CLOSE), count(plain(markdown), CLOSE) + wrappers);
  const withoutDivs = (text) => text.replace(/<\/?div\b[^>]*>|\s+/g, "");
  assert.equal(withoutDivs(html), withoutDivs(plain(markdown)));
};

test("wraps a Markdown table", () => {
  assert.equal(
    render(MARKDOWN_TABLE),
    `${OPEN}\n${plain(MARKDOWN_TABLE)}${CLOSE}\n`,
  );
});

test("keeps the alignment of columns", () => {
  const markdown = "a | b\n:- | -:\n1 | 2\n";
  assert.equal(render(markdown), `${OPEN}\n${plain(markdown)}${CLOSE}\n`);
});

test("keeps attributes that other plugins add to a Markdown table", () => {
  const md = markdownIt().use(plugin);
  md.core.ruler.push("attributes", (state) => {
    state.tokens
      .find(({ type }) => type === "table_open")
      .attrSet("class", "prices");
  });
  assert.match(md.render(MARKDOWN_TABLE), /<table class="prices">/);
});

test("wraps an HTML table, and keeps it as it is", () => {
  assert.equal(render(`${HTML_TABLE}\n`), `${OPEN}${HTML_TABLE}${CLOSE}\n`);
  const table = '<TABLE class="a > b"\n  id=x><tr><td>x</td></tr></TABLE >';
  assert.equal(render(`${table}\n`), `${OPEN}${table}${CLOSE}\n`);
});

test("wraps multiple tables", () => {
  assertOnlyWrapped(
    `${HTML_TABLE}\n${HTML_TABLE}\n\n${MARKDOWN_TABLE}\n\n> ${HTML_TABLE}\n\n- x\n\n  ${HTML_TABLE}\n`,
    5,
  );
});

test("keeps the content around an HTML table", () => {
  const html = `<style>a{}</style><p>before</p>${HTML_TABLE}<p>after</p>\n`;
  assert.equal(
    render(`<div>${html}</div>\n`),
    `<div><style>a{}</style><p>before</p>${OPEN}${HTML_TABLE}${CLOSE}<p>after</p>\n</div>\n`,
  );
});

test("wraps a table with blank lines as a whole", () => {
  const markdown =
    "<table>\n<tr><td>x</td></tr>\n\n<tr><td>y</td></tr>\n\n</table>\n";
  assert.equal(
    render(markdown),
    `${OPEN}${plain(markdown).trimEnd()}${CLOSE}\n`,
  );
});

test("does not close elements that continue after a blank line", () => {
  assertOnlyWrapped(
    `<div class="x">\n${HTML_TABLE}\n\n*text*\n\n</div>\n`,
    1,
  );
});

test("wraps only the outer one of nested tables", () => {
  const nested = (inner) =>
    `<table><tr><td>\n\n${inner}\n\n</td></tr></table>\n`;
  assertOnlyWrapped(nested(HTML_TABLE), 1);
  assertOnlyWrapped(nested(MARKDOWN_TABLE), 1);
  assertOnlyWrapped(
    `<table><tr><td>${HTML_TABLE}${HTML_TABLE}</td></tr></table>\n`,
    1,
  );
});

test("does not wrap tables that are wrapped already", () => {
  for (const [open, close] of [
    ['<div class="scroll-table">', "</div>"],
    ["<figure id=a class='wide scroll-table'>", "</figure>"],
    ["<div class=scroll-table><div></div>", "</div>"],
  ]) {
    assertOnlyWrapped(`${open}${HTML_TABLE}${close}\n`, 0);
    assertOnlyWrapped(`${open}\n\n${MARKDOWN_TABLE}\n\n${close}\n`, 0);
  }
  // but the ones that follow
  assertOnlyWrapped(
    `<div class="scroll-table">${HTML_TABLE}</div>\n\n${MARKDOWN_TABLE}`,
    1,
  );
  // another class
  assertOnlyWrapped(
    `<div class="no-scroll-table">${HTML_TABLE}</div>\n`,
    1,
  );
});

test("ignores tables that are only text", () => {
  for (const markdown of [
    `<!-- ${HTML_TABLE} -->\n`,
    `<script>const a = "${HTML_TABLE}";</script>\n`,
    `<textarea>${HTML_TABLE}</textarea>\n`,
    `<div title="${HTML_TABLE.replaceAll('"', "")}"></div>\n`,
    `\`\`\`html\n${HTML_TABLE}\n\`\`\`\n`,
    "<table-view>x</table-view>\n",
  ]) {
    assert.equal(render(markdown), plain(markdown));
  }
});

test("ignores table tags without a counterpart", () => {
  assertOnlyWrapped("<table><tr><td>x</td></tr>\n", 0);
  assertOnlyWrapped("</table>\n", 0);
  // without an effect on other tables
  assertOnlyWrapped(
    `</table>\n\n<table>\n\n${HTML_TABLE}\n\n${MARKDOWN_TABLE}`,
    2,
  );
});

test("leaves HTML as text when HTML is switched off", () => {
  const md = markdownIt({ html: false });
  const expected = md.render(HTML_TABLE);
  assert.equal(md.use(plugin).render(HTML_TABLE), expected);
});

test("has no tabindex when it is switched off", () => {
  const open = '<div class="scroll-table" style="overflow-x:auto;">';
  for (const markdown of [MARKDOWN_TABLE, `${HTML_TABLE}\n`]) {
    const html = render(markdown, { tabindex: false });
    assert.ok(html.startsWith(open));
    assert.doesNotMatch(html, /tabindex/);
    assert.match(render(markdown, { tabindex: true }), / tabindex="0"/);
  }
});

test("renders the same tokens twice with the same result", () => {
  const md = markdownIt({ html: true }).use(plugin);
  const tokens = md.parse(`${HTML_TABLE}\n\n${MARKDOWN_TABLE}`, {});
  const html = md.renderer.render(tokens, md.options, {});
  assert.equal(count(html, OPEN), 2);
  assert.equal(md.renderer.render(tokens, md.options, {}), html);
});

test("is fast with long and broken HTML", () => {
  const start = performance.now();
  for (const text of ["<a", "<table ", '<table a="', "<!--", "a".repeat(9)]) {
    render(`<div>${text.repeat(20_000)}\n`);
    render(`<div><${text.repeat(20_000)}\n`);
  }
  assert.ok(performance.now() - start < 2000);
});

test("can be loaded with require", () => {
  assert.equal(createRequire(import.meta.url)("../index.js"), plugin);
});

for (const [version, create] of Object.entries({
  13: markdownIt13,
  14: markdownIt14,
  15: markdownIt,
})) {
  test(`works with markdown-it ${version}`, () => {
    const html = create({ html: true })
      .use(plugin)
      .render("a | b\n--- | ---\n1 | 2");
    assert.match(html, /^<div class="scroll-table"[^>]*>\n<table>/);
  });
}
