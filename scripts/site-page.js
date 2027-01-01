/**
 * Fills in the website's pages. `<!-- if android -->…<!-- else -->…<!-- end -->` keeps the part that
 * matches website/release.json, and `{{android.version}}` is replaced by its value.
 *
 * To announce a release, set `android` to { "version": "1.0.0", "size": "60 MB" }. Set `compare` to
 * true once the released app has Compare.
 */
function fillPage(html, release) {
  const page = html
    .replace(
      /[ \t]*<!-- if (\w+) -->\n?([\s\S]*?)(?:[ \t]*<!-- else -->\n?([\s\S]*?))?[ \t]*<!-- end -->\n?/g,
      (_, name, yes, no = '') => {
        if (!(name in release)) throw new Error(`release.json has no "${name}"`);
        return release[name] ? yes : no;
      }
    )
    .replace(/\{\{(\w+)\.(\w+)\}\}/g, (_, name, key) => {
      const value = release[name]?.[key];
      if (!value) throw new Error(`release.json has no "${name}.${key}"`);
      return value;
    });
  if (/<!-- (if|else|end)\b|\{\{/.test(page)) throw new Error('A page has an unfinished condition');
  return page;
}

module.exports = { fillPage };
