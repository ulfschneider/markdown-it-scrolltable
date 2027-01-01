# Preview of markdown-it-scrolltable

Edit `test/preview.md` to try your own tables, and run `npm run preview` again. Make the window narrow, and use the Tab key and the arrow keys to scroll.

## Markdown table

| Country | Capital | Population | Official languages | Currency | Calling code |
| :------ | :------ | ---------: | :----------------- | :------- | -----------: |
| Switzerland | Bern | 9,000,000 | German, French, Italian, Romansh | Swiss franc | +41 |
| Belgium | Brussels | 11,800,000 | Dutch, French, German | Euro | +32 |

## Narrow table

a | b
--- | ---
1 | 2

## HTML table with a blank line

<table>
<tr><th>Averyveryverylongheading</th><th>Anotherveryverylongheading</th><th>Thelastveryverylongheading</th></tr>

<tr><td>1</td><td>2</td><td>3</td></tr>
</table>

## Nested tables

<table><tr><td>Outer</td><td><table><tr><td>Averyveryverylongcellofaninnertable</td><td>Anotherveryverylongcell</td></tr></table></td></tr></table>
