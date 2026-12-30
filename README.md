# Leave management

Ask for leave, have a manager decide, and keep every balance right. It runs in the terminal, and
the same code also runs a page in the browser.

**Try it:** https://bredan-nduko.vercel.app/demo/leave/

- Six kinds of leave, each with its own balance per person.
- Days are held as soon as someone asks, and given back if the request is rejected or cancelled.
- Only managers and admins decide, and nobody decides their own request.
- Requests that overlap, start after they end or go over the balance are refused with a reason.

Everything is kept in memory, so it starts fresh each time.

## Run it

```bash
npm install
npm run dev         # in the terminal
npm run build:demo  # the page, in dist-demo/
npm test
```
