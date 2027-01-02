# markdown-it-scrolltable

A [markdown-it](https://github.com/markdown-it/markdown-it) plugin to wrap tables into a `<div>` for horizontal scrolling on narrow screens.

A wide table does not fit on the screen of a phone. Without the plugin, the whole page becomes too wide. With the plugin, only the table scrolls. It works for Markdown tables and for HTML tables in your Markdown, needs no JavaScript in the browser, and has no dependencies.

The following Markdown table

```markdown
Column | Column
------ | ------
Cell   | Cell
```

will become

```html
<div class="scroll-table" style="overflow-x:auto;" tabindex="0">
<table>
<thead>
<tr>
<th>Column</th>
<th>Column</th>
</tr>
</thead>
<tbody>
<tr>
<td>Cell</td>
<td>Cell</td>
</tr>
</tbody>
</table>
</div>
```

See the [changelog](https://github.com/ulfschneider/markdown-it-scrolltable/blob/main/CHANGELOG.md) for what is new in each version.

## Install

```sh
npm install markdown-it-scrolltable
```

The plugin requires Node.js 20 or later.

markdown-it is a [peer dependency](https://docs.npmjs.com/cli/configuring-npm/package-json#peerdependencies), in version 13 or later. This means the plugin works with the markdown-it of your project, and does not bring its own. If your project has none, npm installs it.

## Use

```js
import markdownIt from 'markdown-it'
import markdownItScrolltable from 'markdown-it-scrolltable'

const md = markdownIt({ html: true })
md.use(markdownItScrolltable)

const html = md.render(markdown)
```

The setting `html: true` belongs to markdown-it, and allows HTML in your Markdown. You only need it for HTML tables.

With CommonJS, write `const markdownItScrolltable = require('markdown-it-scrolltable')` instead of the `import`.

For [11ty](https://www.11ty.dev), add the plugin in your `eleventy.config.js`:

```js
import markdownItScrolltable from 'markdown-it-scrolltable'

export default function (eleventyConfig) {
  eleventyConfig.amendLibrary('md', (md) => md.use(markdownItScrolltable))
}
```

If other plugins create HTML tables, add this plugin after them.

## Options

The options are optional. These are the default values:

```js
md.use(markdownItScrolltable, {
  tabindex: true,
  verbose: false
})
```

- `tabindex`: A value of `true` will add `tabindex="0"` to the `<div>`, see [accessibility](#accessibility). Default is `true`.
- `verbose`: A value of `true` will activate detailed logging. Default is `false`.
- `eleventyConfig`: The configuration of Eleventy, to [show a summary](#see-what-happened-in-a-build) at the end of a build. Not set by default.

### See what happened in a build

With [Eleventy](https://www.11ty.dev), the plugin can show a summary at the end of every build. Hand over the configuration of Eleventy:

```js
eleventyConfig.amendLibrary('md', (md) => md.use(markdownItScrolltable, { eleventyConfig }))
```

```text
[markdown-it-scrolltable] 42 tables wrapped
```

The same table counts once per file. With the option `--quiet` of Eleventy, nothing is shown.

## Accessibility

With `tabindex="0"`, visitors who use a keyboard instead of a mouse or a touchscreen can reach the table with the Tab key, and then scroll it with the arrow keys. Without it, some browsers give them no way to see the hidden columns.

The downside is that the Tab key stops at every table, also when the table fits on the screen. If your tables are always narrow, you can switch it off:

```js
md.use(markdownItScrolltable, { tabindex: false })
```

Browsers show an outline around the table when it is reached with the keyboard. Don´t remove it with CSS, because it shows visitors where they are.

## HTML tables

HTML tables are wrapped like Markdown tables. Their HTML stays as it is:

- Of nested tables, only the outer one is wrapped.
- A table inside of an element with the class `scroll-table` is not wrapped again. Use this to write the wrapper yourself, for example to give it other attributes.
- A table without an end tag is not wrapped.

## Style the wrapper

Use the class `scroll-table` in your CSS, for example to set the space around tables:

```css
.scroll-table {
  margin-block: 2rem;
}
.scroll-table > table {
  margin-block: 0;
}
```

By default, browsers make the columns narrower before a table scrolls. To keep the text of the header cells in a single line, and scroll earlier, add:

```css
.scroll-table th {
  white-space: nowrap;
}
```

## Upgrade from version 0.1

1. Install the new version:

   ```sh
   npm install markdown-it-scrolltable@latest
   ```

2. Decide whether you want to keep the [`tabindex`](#accessibility), which is new.
3. If you have HTML tables without a `<tbody>`, check how they look. The plugin does not add it to the HTML any more. Browsers add it when they load a page, so this only matters if you process the HTML in another way.
