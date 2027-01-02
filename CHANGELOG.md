# Changelog

All notable changes to markdown-it-scrolltable are documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html). For this plugin, the numbers mean:

- **Major:** projects that use the plugin may need changes, for example because the HTML around a table is different or an option is removed
- **Minor:** something new that does not require changes, like another option
- **Patch:** only bug fixes

Version 0.1.6, which only changed the documentation, is not listed.

## [Unreleased]

## [1.1.1] - 2027-01-02

### Changed

- declare markdown-it 13 or later as a peer dependency, which npm then checks, and explain it in the README

## [1.1.0] - 2027-01-02

### Added

- show a summary at the end of a build with Eleventy, when the option `eleventyConfig` is set
- show details with the option `verbose`

## [1.0.0] - 2027-01-01

### Added

- allow to scroll tables with the keyboard, by adding `tabindex="0"` to the `<div>` around a table. Switch it off with the option `tabindex: false`

### Changed

- **Breaking:** require Node.js 20 or later
- **Breaking:** leave the HTML of your tables as it is. Before, HTML tables were parsed and written again, which for example added a missing `<tbody>`. CSS that relies on it may need changes
- wrap only the outer table when a Markdown table is inside of an HTML table
- do not wrap a Markdown table that is inside of an element with the class `scroll-table` already
- leave HTML tables without an end tag as they are

### Removed

- remove the dependency to cheerio. The plugin has no dependencies any more

### Fixed

- wrap HTML tables with blank lines as a whole, instead of closing the table at the first blank line
- do not add end tags to elements that contain a table and a blank line
- keep `<style>` and other elements in front of an HTML table, which were removed before
- keep the attributes that other plugins add to Markdown tables, like a `class`

## [0.1.10] - 2025-10-05

### Fixed

- wrap HTML tables again, which did not work in version 0.1.9

## [0.1.9] - 2025-10-05

### Fixed

- load the plugin without an error, which did not work in the versions 0.1.7 and 0.1.8

## [0.1.8] - 2025-10-05

This version can not be loaded, do not use it.

### Changed

- change how cheerio is imported

## [0.1.7] - 2025-10-05

This version can not be loaded, do not use it.

### Changed

- update cheerio to 1.1.2
- do not wrap HTML tables that are inside of an element with the class `scroll-table` already

## [0.1.5] - 2020-12-25

### Fixed

- wrap only the outer one of nested HTML tables

## [0.1.4] - 2020-12-25

### Changed

- change how nested HTML tables are found, which did not work until version 0.1.5

## [0.1.3] - 2020-12-25

### Fixed

- find HTML tables with cheerio again, to wrap tables with and without attributes

## [0.1.2] - 2020-12-21

### Changed

- search only for the outer one of nested HTML tables. This version breaks HTML tables, do not use it

## [0.1.1] - 2020-12-21

### Changed

- find HTML tables by searching for their tags, instead of using cheerio

## [0.1.0] - 2020-12-20

### Added

- wrap Markdown tables and HTML tables into a `<div>` for horizontal scrolling

[unreleased]: https://github.com/ulfschneider/markdown-it-scrolltable/compare/v1.1.1...HEAD
[1.1.1]: https://github.com/ulfschneider/markdown-it-scrolltable/compare/v1.1.0...v1.1.1
[1.1.0]: https://github.com/ulfschneider/markdown-it-scrolltable/compare/v1.0.0...v1.1.0
[1.0.0]: https://github.com/ulfschneider/markdown-it-scrolltable/compare/f0092db...v1.0.0
[0.1.10]: https://github.com/ulfschneider/markdown-it-scrolltable/compare/20109ab...f0092db
[0.1.9]: https://github.com/ulfschneider/markdown-it-scrolltable/compare/c8ce8b2...20109ab
[0.1.8]: https://github.com/ulfschneider/markdown-it-scrolltable/compare/7b4ff8f...c8ce8b2
[0.1.7]: https://github.com/ulfschneider/markdown-it-scrolltable/compare/d9b885d...7b4ff8f
[0.1.5]: https://github.com/ulfschneider/markdown-it-scrolltable/compare/2aa824f...530fb19
[0.1.4]: https://github.com/ulfschneider/markdown-it-scrolltable/compare/8b6364f...2aa824f
[0.1.3]: https://github.com/ulfschneider/markdown-it-scrolltable/compare/c402f04...8b6364f
[0.1.2]: https://github.com/ulfschneider/markdown-it-scrolltable/compare/452de1c...c402f04
[0.1.1]: https://github.com/ulfschneider/markdown-it-scrolltable/compare/39e2d79...452de1c
[0.1.0]: https://github.com/ulfschneider/markdown-it-scrolltable/commits/39e2d79
