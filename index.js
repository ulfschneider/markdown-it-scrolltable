const { createLog } = require("./log.js");

const CLASS_NAME = "scroll-table";

const DEFAULT_SETTINGS = {
  tabindex: true,
  verbose: false,
};

// Finds the tags in HTML. Comments, and elements that contain only text,
// are matched as a whole, to ignore everything that looks like a tag in there.
// The lookaheads (?![\w-]) make sure that names are complete.
const COMMENT = /<!--[^]*?(?:-->|$)/;
const TEXT_ELEMENT =
  /<(script|style|textarea|title)(?![\w-])[^]*?(?:<\/\1\s*>|$)/;
const TAG =
  /<(?<slash>\/?)(?<name>[a-z][\w-]*)(?![\w-])(?<attributes>(?:"[^"]*"|'[^']*'|[^"'<>])*)>/;
const HTML = new RegExp(
  [COMMENT, TEXT_ELEMENT, TAG].map(({ source }) => source).join("|"),
  "gi",
);
const CLASS_ATTRIBUTE = /\sclass\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"']+))/i;

function isWrapper(attributes) {
  const [, ...values] = attributes.match(CLASS_ATTRIBUTE) ?? [];
  const classes = values.find((value) => value !== undefined) ?? "";
  return classes.split(/\s+/).includes(CLASS_NAME);
}

/**
 * List the tags of a document in their order. markdown-it splits HTML at blank lines,
 * therefore the start and the end of a table can be in different tokens.
 * @param {Object[]} tokens The tokens of markdown-it
 * @returns {{name: String, isStart: Boolean, isWrapper: Boolean, token: Number, from: Number, to: Number}[]}
 *   Where token is the index of the token. from and to are the position in its content,
 *   and missing for Markdown tables, which have tokens of their own
 */
function findTags(tokens) {
  const tags = [];
  tokens.forEach(({ type, content }, token) => {
    if (type === "table_open" || type === "table_close") {
      const isStart = type === "table_open";
      tags.push({ name: "table", isStart, isWrapper: false, token });
    } else if (type === "html_block") {
      for (const { 0: text, index, groups } of content.matchAll(HTML)) {
        if (groups.name) {
          tags.push({
            name: groups.name.toLowerCase(),
            isStart: !groups.slash,
            isWrapper: isWrapper(groups.attributes),
            token,
            from: index,
            to: index + text.length,
          });
        }
      }
    }
  });
  return tags;
}

/**
 * Find the tables that need a wrapper, which are those that are
 * not inside of another table, and not inside of a wrapper already.
 * Tags without a counterpart are ignored.
 * @returns {{start: Object, end: Object}[]} The tags of the tables
 */
function findTables(tags) {
  const open = new Map(); // the start tags that are not closed yet, by name
  const elements = [];
  tags.forEach((tag, position) => {
    if (!open.has(tag.name)) {
      open.set(tag.name, []);
    }
    if (tag.isStart) {
      open.get(tag.name).push(position);
      return;
    }
    const start = open.get(tag.name).pop();
    if (
      start !== undefined &&
      (tag.name === "table" || tags[start].isWrapper)
    ) {
      elements.push({ start, end: position });
    }
  });

  const tables = [];
  let covered = -1; // the end of the last outer element
  for (const { start, end } of elements.sort((a, b) => a.start - b.start)) {
    if (start > covered) {
      covered = end;
      if (tags[start].name === "table" && !tags[start].isWrapper) {
        tables.push({ start: tags[start], end: tags[end] });
      }
    }
  }
  return tables;
}

/**
 * A markdown-it plugin to wrap tables into a div, for horizontal scrolling on narrow screens.
 *
 * @param {Object} md The markdown instance
 * @param {Object} options The settings of the plugin, optional
 * @param {Boolean} options.tabindex A value of true will add tabindex="0" to the div,
 *   to allow scrolling with the keyboard. Default is true.
 * @param {Boolean} options.verbose When true, logging is detailed. Default is false.
 * @param {Object} options.eleventyConfig The configuration of Eleventy, to show a summary
 *   at the end of a build. Optional.
 */
function scrollTablePlugin(md, options) {
  const { eleventyConfig, ...settings } = { ...DEFAULT_SETTINGS, ...options };
  const { verbose } = settings;
  const log = createLog({
    name: "markdown-it-scrolltable",
    one: "table",
    many: "tables",
    verb: "wrapped",
    verbose,
    eleventyConfig,
  });
  if (verbose) {
    log.detail(`Settings ${JSON.stringify(settings, null, "  ")}`);
  }
  const startTag = `<div class="${CLASS_NAME}" style="overflow-x:auto;"${settings.tabindex ? ' tabindex="0"' : ""}>`;
  const endTag = "</div>";

  md.core.ruler.push("scroll_table", (state) => {
    const { tokens, env } = state;
    // Eleventy provides the file
    const file = env?.page?.inputPath;

    const createToken = (content, level) => {
      const token = new state.Token("html_block", "", 0);
      token.content = `${content}\n`;
      token.block = true;
      token.level = level;
      return token;
    };
    const insert = ({ token, isStart, from, to }, html) => {
      if (from === undefined) {
        // a Markdown table, which gets the tag as a separate token
        const { level } = tokens[token];
        tokens.splice(isStart ? token : token + 1, 0, createToken(html, level));
      } else {
        const { content } = tokens[token];
        const position = isStart ? from : to;
        tokens[token].content =
          content.slice(0, position) + html + content.slice(position);
      }
    };

    const tables = findTables(findTags(tokens));
    tables.forEach(({ start, end }, i) => {
      const source = tokens
        .slice(start.token, end.token + 1)
        .map(({ content }) => content)
        .join("\n");
      // one token of HTML can have several tables
      log.add({
        file,
        source: `${start.from} ${source}`,
        label: `Table ${i + 1}`,
      });
    });

    // backwards, to keep the positions of what is not handled yet
    for (const { start, end } of tables.reverse()) {
      insert(end, endTag);
      insert(start, startTag);
    }
  });
}

module.exports = scrollTablePlugin;
