# ATLAS

Start the local website with automatic updates:

```bash
python3 dev_server.py
```

Open <http://127.0.0.1:8000/> on the computer running the server. By default,
the server also accepts connections from other devices on the local network
and prints their browser addresses at startup. `/website/` and
`/website/index.html` also work.

Alternatively, run **Terminal → Run Task → ATLAS: Website mit Live-Reload** in
VS Code. Stop any previous server on port 8000 with `Ctrl+C` first.

Saved changes in `website/` and `data/` appear in the browser within about one
second. The development server disables file caching. No additional Python
packages are required.

Optional: `python3 dev_server.py --port 8001`. Stop the server with `Ctrl+C`.
To allow access only from the same computer, use
`python3 dev_server.py --bind 127.0.0.1`.

## Auf dem Mac entwickeln, auf einem anderen PC ansehen

1. Mac und anderen PC mit demselben lokalen Netzwerk verbinden (WLAN oder LAN).
2. Im Projektordner auf dem Mac `python3 dev_server.py` starten. Einen bereits
   laufenden Server zuerst mit `Ctrl+C` beenden, damit die neue Einstellung gilt.
3. Die im Terminal hinter **Auf dem anderen PC** angezeigte Adresse im Browser
   des anderen PCs öffnen, zum Beispiel `http://192.168.1.23:8000/`.
4. Auf dem Mac Dateien in `website/` oder `data/` bearbeiten und speichern.
   Die geöffnete Seite auf dem anderen PC lädt innerhalb von etwa einer Sekunde
   automatisch neu. Der Server muss dabei weiterlaufen.

Auf dem anderen PC ist keine Installation und keine Kopie des Projekts nötig.
`localhost` und `127.0.0.1` verweisen immer auf das Gerät, auf dem der Browser
läuft; verwende dort die angezeigte Netzwerkadresse des Macs. Falls mehrere
Adressen erscheinen, nimm die des gemeinsamen WLANs oder LANs.

Falls die Verbindung nicht klappt: Eingehende Verbindungen für Python in der
macOS-Firewall erlauben und prüfen, ob beide Geräte im selben Netzwerk sind.
Ein Gast-WLAN kann Verbindungen zwischen Geräten blockieren. Der Server ist
für ein vertrauenswürdiges lokales Netzwerk gedacht; eine Portfreigabe am
Router ist dafür nicht nötig. Nach einem Netzwerkwechsel kann sich die Adresse
ändern; dann den Server neu starten und die neue Adresse öffnen.

Bei VS Code Remote SSH läuft der Server auf dem SSH-Zielrechner. Verwende dessen
erreichbare Netzwerkadresse. Für einen ausschließlich lokalen Zugriff kannst
du alternativ Port 8000 in VS Code weiterleiten und dessen Browseradresse öffnen.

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
