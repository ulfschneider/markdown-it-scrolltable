// The summaries by the configuration of Eleventy. While serving, Eleventy makes a new
// markdown instance for every build, but there must be only one summary.
const summaries = new WeakMap();

/**
 * Without colors if the output is not a terminal, or if NO_COLOR is set.
 * There is no process in browsers.
 */
function colorize(method, code, text) {
  const { env, stdout, stderr } = globalThis.process ?? {};
  const force = env?.FORCE_COLOR;
  const hasColors = force
    ? !["0", "false"].includes(force)
    : (method === "log" ? stdout : stderr)?.hasColors?.();
  const end = code === 1 ? 22 : 39;
  return hasColors ? `\x1b[${code}m${text}\x1b[${end}m` : text;
}

function print(method, name, message) {
  console[method](colorize(method, 1, `[${name}]`), message);
}

function createSummary(eleventyConfig, { name, one, many, verb }) {
  // what was found in a build, by file and source, because a page
  // can be rendered again for a feed
  const entries = new Map();
  let previousList = "";

  // Without a file, it can be a part of a page that is rendered again by a filter.
  // Then it is only counted for the file.
  function getEntries() {
    const all = [...entries.values()];
    const known = new Set(
      all.filter(({ file }) => file).map(({ source }) => source),
    );
    return all.filter(({ file, source }) => file || !known.has(source));
  }

  function createList(problems) {
    const files = new Map();
    for (const { file = "unknown file", label, problem } of problems) {
      const lines = files.get(file) ?? [];
      files.set(file, [...lines, `    ${label} (${problem})`]);
    }
    return [...files]
      .sort(([a], [b]) => (a < b ? -1 : 1))
      .map(([file, lines]) => [`  ${file}`, ...lines].join("\n"))
      .join("\n");
  }

  function summarize() {
    const all = getEntries();
    const problems = all.filter(({ problem }) => problem);
    const list = createList(problems);
    // while serving, the same list is not shown again with every build
    const isNewList = list !== "" && list !== previousList;
    previousList = list;
    // false with the option --quiet, which still shows problems
    const isVerbose = eleventyConfig.logger?.isVerbose ?? true;
    if (all.length === 0 || !(isVerbose || isNewList)) {
      return;
    }

    const count = all.length - problems.length;
    const method = problems.length === 0 ? "log" : "warn";
    const text = `${count} ${count === 1 ? one : many} ${verb}`;
    // green for what is done, like Eleventy
    const done = count > 0 ? colorize(method, 32, text) : text;
    if (problems.length === 0) {
      print(method, name, done);
      return;
    }
    const notDone =
      `${problems.length} not ${verb}` + (isNewList ? `:\n${list}` : "");
    print(method, name, `${done}, ${colorize(method, 33, notDone)}`);
  }

  eleventyConfig.on("eleventy.before", () => entries.clear());
  eleventyConfig.on("eleventy.after", summarize);
  // a changed configuration starts without listeners
  eleventyConfig.on("eleventy.reset", () => summaries.delete(eleventyConfig));

  return entries;
}

/**
 * @param {Object} settings
 * @param {String} settings.name The name of the plugin
 * @param {String} settings.one What the plugin changes, like "table"
 * @param {String} settings.many The plural of it
 * @param {String} settings.verb What the plugin does, like "wrapped"
 * @param {Boolean} settings.verbose When true, details are shown
 * @param {Object} settings.eleventyConfig The configuration of Eleventy, optional.
 *   With it, there is a summary at the end of a build
 */
function createLog({ verbose, eleventyConfig, ...texts }) {
  if (eleventyConfig && !summaries.has(eleventyConfig)) {
    summaries.set(eleventyConfig, createSummary(eleventyConfig, texts));
  }
  const entries = eleventyConfig && summaries.get(eleventyConfig);

  const detail = (message) => {
    if (verbose) {
      print("log", texts.name, message);
    }
  };

  return {
    detail,

    /**
     * @param {Object} entry
     * @param {String} entry.file The file, if it is known
     * @param {String} entry.source What was found. The same source counts once per file
     * @param {String} entry.label How it is shown
     * @param {String} entry.problem Why it is not changed, or nothing if it is
     */
    add({ file, source, label, problem }) {
      detail(
        `${label} is ${problem ? "not " : ""}${texts.verb}` +
          (file ? ` in ${file}` : "") +
          (problem ? ` (${problem})` : ""),
      );
      entries?.set(`${file} ${source}`, { file, source, label, problem });
    },
  };
}

module.exports = { createLog };
