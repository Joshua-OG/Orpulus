// The library's filters, kept while you move around the site: open a game, press Back, and your
// search is still there. Only ever changed by the browser, so the server always renders the defaults.
export const lib = $state({ search: '', category: 'all', players: 0, kind: 'all', open: {} });
