# The Puerto Rican Lighthouse

A free website that helps people in Puerto Rico find help near them: food, health care, housing, jobs and more, in English and Spanish.

## How to run it

1. Open a terminal in this folder.
2. Type `node main.js` and press Enter.
3. The site opens at http://localhost:8000. Press Ctrl + C to stop it.

Double-clicking `index.html` won't work, because browsers block a page from loading other files from your computer. `main.js` starts a small local web server so the files can load. On Netlify the site works normally.

## What each file does

```
index.html              The page shell: loads the fonts, the styles and the scripts
main.js                 Starts a small local web server so you can open the site on your computer
slide.html              The coded title slide for the presentation
css/style.css           Hover effects, animations, and the phone and tablet layouts
data/data.json          All the content: 238 places, 17 events, 84 sources, 78 towns, 10 topics

pages/                  The HTML of each part of the site, with {{blanks}} the JavaScript fills in
  header.html           Logo, menu, text-size and language buttons (every page)
  home-hero.html        Big title, search bar, numbers, lighthouse picture
  home-topics-map.html  Topic icons, the map of Puerto Rico, this week's events
  home-results.html     Search results list
  home-finder.html      The 4 quick questions and the matches
  place.html            One place's page
  events.html           The Events page
  event.html            One event's page
  my-plan.html          My plan
  sources-metrics.html  Sources & metrics
  footer.html           Help phone lines and footer links (every page)

js/                     The JavaScript, one job per file
  engine.js             Fills the {{blanks}} and updates the screen when something changes
  app.js                Remembers what the visitor did (page, search, saved places)
  data.js               Loads data/data.json and gets it ready for searching
  text.js               Every word on the site, in English and Spanish
  helpers.js            Open/closed hours, topic colors and icons, saving, copying, changing pages
  search.js             The search, words that mean the same thing, typo fixing
  events.js             Works out the real dates of repeating events
  render.js             Builds the parts shared by every page, then calls the page files below
  pages/                One file per page: what that page shows and what its buttons do
  start.js              Loads everything and draws the first page
```

## How it works, in short

1. `start.js` loads `data/data.json` and joins the files in `pages/` into one page.
2. `engine.js` reads that page, and wherever it sees `{{something}}`, it asks the JavaScript for the value.
3. When a visitor taps something, the JavaScript changes `this.state`, and the engine redraws only what changed.
4. My plan is saved in the browser's own storage (`localStorage`), so it stays after closing the page, on that device only.

Built with HTML, CSS and JavaScript. No accounts and no database. Published on Netlify.
