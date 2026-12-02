/**
 * PollUnit vote scraper (browser console)
 *
 * Prints who voted for which option on the CURRENT page of a PollUnit poll:
 *   Name <TAB> Option A <TAB> Option B ...
 * Slots/options are detected automatically from the page, nothing is hard-coded.
 *
 * Usage
 *   1. Open your poll in the browser (admin link, logged in).
 *   2. Open the developer tools (F12) -> Console.
 *   3. Paste this whole file, press Enter.
 *   4. Output is logged AND copied to the clipboard (paste into Excel / Sheets, delimiter: tab).
 *
 * IMPORTANT: PollUnit shows participants page by page. If your poll has several
 * voter pages, go to each page and run the script again on every page, then merge the outputs.
 *
 * Only use it on polls you own or administer. Not affiliated with PollUnit.
 * Untested against every poll type: if names/options come out wrong, check the
 * DEBUG lines in the console and adjust the selectors at the top.
 */
(() => {
  // --- selectors (adjust here if PollUnit changes its markup) -----------------
  const SEL = {
    voterName: '.carouselVoter-sidebar[data-voter-id]',               // one per participant
    cell: '.carouselVoter[data-voter-id][data-option-id]'             // one per participant x option
  };
  const clean = s => (s || '').replace(/\s+/g, ' ').trim();

  // participants (id -> {name, picks, own})
  const voters = new Map();
  document.querySelectorAll(SEL.voterName).forEach(el => {
    voters.set(el.getAttribute('data-voter-id'), { name: clean(el.innerText), picks: new Set(), own: false });
  });

  // option ids in page order + labels
  const optionIds = [];
  const label = {};
  document.querySelectorAll('[data-option-id]').forEach(el => {
    if (el.closest('.carouselVoter, .voteData')) return;          // skip the vote cells themselves
    const id = el.getAttribute('data-option-id');
    // use the first leaf text (e.g. <span>A1</span>) so extra info like "Info 6" is not appended
    const leaf = [el, ...el.querySelectorAll('*')].find(n => !n.children.length && clean(n.innerText));
    const t = clean(leaf ? leaf.innerText : el.innerText);
    if (id && t && t.length <= 60 && !label[id]) label[id] = t;
  });
  // Fallback: leaf elements that look like a label (e.g. <span>A1</span>), in page order
  const leafLabels = [...document.querySelectorAll('span,div,p,td,th,li,label')]
    .filter(e => !e.children.length && !e.closest('.carouselVoter, .carouselVoter-sidebar') && /^[\w .:\/-]{1,30}$/.test(clean(e.innerText)));

  document.querySelectorAll(SEL.cell).forEach(el => {
    const vid = el.getAttribute('data-voter-id');
    const oid = el.getAttribute('data-option-id');
    if (!optionIds.includes(oid)) optionIds.push(oid);
    if (!voters.has(vid)) {
      voters.set(vid, { name: el.getAttribute('data-user-name') || '?' + vid, picks: new Set(), own: false });
    }
    const v = voters.get(vid);

    // The logged-in user's own row is editable (radio buttons) -> read the checked one.
    const radios = [...el.querySelectorAll('input[type=radio]')];
    if (radios.length) {
      v.own = true;
      // Each option has a "no" radio first and a "yes" radio last (class contains "success").
      const yesRadio = radios.find(r => /success/i.test(r.className)) || radios[radios.length - 1];
      if (radios.length > 1 && yesRadio.checked) v.picks.add(oid);
      return;
    }
    // Other participants: static markup. A "yes" cell carries a check/yes marker.
    const marker = (el.className || '') + ' ' + (el.innerHTML || '');
    const yes = /(voted|vote-yes|checked|check|yes|selected|active|fa-check|bi-check)/i.test(marker)
      && !/(no-vote|not-voted|unvoted|vote-no)/i.test(marker);
    if (yes) v.picks.add(oid);
  });

  // fall back to "Option N" (page order) if the page exposes no readable labels
  optionIds.sort((a, b) => Number(a) - Number(b));
  if (!Object.keys(label).length) {
    // take the first run of leaf elements whose count equals the number of options
    const texts = leafLabels.map(e => clean(e.innerText));
    for (let i = 0; i + optionIds.length <= texts.length; i++) {
      const run = texts.slice(i, i + optionIds.length);
      if (new Set(run).size === run.length && run.every(x => x.length <= 12)) {
        run.forEach((x, k) => { label[optionIds[k]] = x; });
        break;
      }
    }
  }
  const labelsFound = Object.keys(label).length;   // before the "Option N" fallback below
  optionIds.forEach((id, i) => { if (!label[id]) label[id] = 'Option ' + (i + 1); });
  const order = Object.fromEntries(optionIds.map((id, i) => [id, i]));

  const out = [...voters.values()].map(v =>
    [v.name + (v.own ? ' (own row, please check)' : ''),
     ...[...v.picks].sort((a, b) => order[a] - order[b]).map(id => label[id])].join('\t')
  ).join('\n');

  console.log(out);
  console.log('DEBUG participants on this page:', voters.size, '| options:', optionIds.length,
    '| real labels found:', labelsFound);
  const sample = document.querySelector(SEL.cell);
  console.log('DEBUG sample cell:', sample ? sample.outerHTML.slice(0, 400) : 'none found');
  try { copy(out); console.log('Copied to clipboard.'); } catch (e) { /* copy() only exists in devtools */ }
})();
