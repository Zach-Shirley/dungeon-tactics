// Sends commands to the open desk (tools/desk.mjs)
const r = await fetch('http://127.0.0.1:4182/', { method: 'POST', body: process.argv.slice(2).join(' ') }); console.log(await r.text());
