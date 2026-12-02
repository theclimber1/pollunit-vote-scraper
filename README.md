# pollunit-vote-scraper

A browser-console script that shows **who voted for which option** in a
[PollUnit](https://pollunit.com) poll, for example a scheduling poll with many time slots.
Options and participants are detected automatically.

Output (tab-separated, also copied to the clipboard):

```
Alice    Slot 1    Slot 4
Bob      Slot 2
```

## Usage

1. Open your poll in the browser (admin link, logged in).
2. Open the developer tools (`F12`) and go to **Console**.
3. Paste the contents of `pollunit-vote-scraper.js` and press Enter.
4. Paste the result into Excel / Google Sheets (delimiter: tab).

### Several pages of participants

PollUnit shows participants page by page. **If your poll has more than one page of
participants, open each page and run the script again on every page**, then combine the outputs.
The script only reads the page you are currently on.

## Notes

- Your own row (the logged-in user) is editable on the page; it is read from the selected
  radio button and marked `(own row, please check)`.
- If options show up as `Option 1`, `Option 2`, ..., the page did not expose readable labels;
  the order is the page order.
- The script depends on PollUnit's current HTML. If something comes out wrong, look at the
  `DEBUG` lines in the console and adjust the selectors at the top of the file.
- Use it only on polls you own or administer. PollUnit's terms may restrict automated
  extraction or exports; you are responsible for your use. Not affiliated with PollUnit.
  Provided as is, without warranty.

## License

MIT, see `LICENSE`.
