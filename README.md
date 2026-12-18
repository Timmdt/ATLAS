# ATLAS

Start the local website with automatic updates:

```bash
python3 dev_server.py
```

Open <http://127.0.0.1:8000/>. When using Remote SSH in VS Code, forward port 8000
and open its browser address. `/website/` and `/website/index.html` also work.

Alternatively, run **Terminal → Run Task → ATLAS: Website mit Live-Reload** in
VS Code. Stop any previous server on port 8000 with `Ctrl+C` first.

Saved changes in `website/` and `data/` appear in the browser within about one
second. The development server disables file caching. No additional Python
packages are required.

Optional: `python3 dev_server.py --port 8001`. Stop the server with `Ctrl+C`.

## Interface languages

Use the language selector in the sidebar to switch between English and German.
An explicit choice is saved in browser storage. On the first visit, ATLAS uses
the first supported browser language and falls back to English. If storage is
blocked, switching still works for the current visit. Switching languages keeps
any text already entered in the chat box.

Translations live in `website/locales/en.js` and `website/locales/de.js`. Add the
same key to both files, using English key names:

```js
"chat.new": "New chat",
```

Use the key in HTML to translate text:

```html
<button data-i18n="chat.new">New chat</button>
```

For placeholders and accessible labels, use `data-i18n-placeholder` and
`data-i18n-aria-label`. Keep English fallback text in the HTML. Apply `data-i18n`
to the text element itself, since translation replaces its text content.

For text created in JavaScript, import `translate` from `./i18n.js` and call
`translate("chat.new")`. Existing marked elements update when the user changes
the language. Generate future dates and numbers with `Intl` using
`document.documentElement.lang` as the locale.

These translations cover interface text. Chat messages and AI response languages
will be handled separately when chat functionality is added.
