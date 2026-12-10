/*
  Starts the site: loads the data and the page files, then draws the first page.
  The page files are joined in this order to make the full page.
*/

const PAGE_FILES = [
  'pages/header.html',
  'pages/home-hero.html',
  'pages/home-topics-map.html',
  'pages/home-results.html',
  'pages/home-finder.html',
  'pages/place.html',
  'pages/events.html',
  'pages/event.html',
  'pages/my-plan.html',
  'pages/sources-metrics.html',
  'pages/footer.html',
];

Promise.all([
  fetch('data/data.json').then((r) => {
    if (!r.ok) throw new Error('data.json: ' + r.status);
    return r.json();
  }),
  Promise.all(
    PAGE_FILES.map((file) =>
      fetch(file).then((r) => {
        if (!r.ok) throw new Error(file + ': ' + r.status);
        return r.text();
      }),
    ),
  ),
])
  .then(([data, pages]) => {
    window.PRL_DATA = data;
    // remove the comment at the top of each page file, then join them
    const template = pages.map((p) => p.replace(/^<!--[\s\S]*?-->\n/, '')).join('');
    new DCRuntime(template, Component, document.getElementById('app'));
  })
  .catch((err) => {
    console.error(err);
    document.getElementById('app').innerHTML =
      '<p style="font:18px system-ui;padding:40px;max-width:640px">Could not load the site files. ' +
      'Start it with "node main.js" (or open the Netlify link) instead of double-clicking index.html.</p>';
  });
