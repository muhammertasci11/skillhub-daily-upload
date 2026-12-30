<div align="center">

<img src="docs/icon.png" width="96" height="96" alt="SkillHub Daily Upload" />

# SkillHub Daily Upload

**Ein Gumroad-Katalog-Uploader, der eine Liste von MCP-Skills täglich zehn auf einmal abarbeitet und seinen Ledger nach jedem einzelnen Skill zurück ins Repository committet.**

[![License: MIT](https://img.shields.io/github/license/muhammertasci11/skillhub-daily-upload?style=flat-square&label=license)](LICENSE)
![Node.js 18+](https://img.shields.io/badge/Node.js-18%2B-339933?style=flat-square&logo=nodedotjs&logoColor=white)
![Dependencies: 0](https://img.shields.io/badge/dependencies-0-1b6a61?style=flat-square)
![Catalog: 832 entries](https://img.shields.io/badge/catalog-832%20entries-99331f?style=flat-square)
![Tests: 14 passing](https://img.shields.io/badge/tests-14%20passing-1b6a61?style=flat-square)

[Website](https://muhammertasci11.github.io/skillhub-daily-upload/) &nbsp;·&nbsp; [Repository](https://github.com/muhammertasci11/skillhub-daily-upload) &nbsp;·&nbsp; [Issues](https://github.com/muhammertasci11/skillhub-daily-upload/issues)

[English](README.md) &nbsp;·&nbsp; [Türkçe](README.tr.md) &nbsp;·&nbsp; **Deutsch**

</div>

<p align="center">
  <img src="docs/shots/demo.gif" width="880" alt="Terminalaufnahme: npm run status gibt 832 Katalogeinträge, 487 hochgeladen, 345 fehlgeschlagen und 0 ausstehend aus; npm run dry-run zeigt dieselben Summen und meldet, dass nichts aussteht." />
</p>

<p align="center"><sub>Echte Ausgabe von <code>npm run status</code> und <code>npm run dry-run</code> gegen Katalog und Ledger dieses Repositorys. Es werden keine Netzwerkaufrufe gemacht.</sub></p>

SkillHub Daily Upload besteht aus einem einzelnen Node.js-Skript plus einem GitHub-Actions-Workflow. Der Katalog liegt in `skills-index.json` (832 Skills, jeder mit Ordnername, Anzeigename und Beschreibung), der Zustand in `upload-progress.json` (`uploaded`, `failed`, `lastRun`). Bei jedem Lauf wählt das Skript bis zu zehn Skills aus, die in keiner der beiden Ledger-Listen stehen, postet jeden einzeln an den Endpunkt `/v2/products` von Gumroad, speichert den Ledger nach jedem Skill und wartet 1,5 Sekunden zwischen den Anfragen. Der Workflow committet den aktualisierten Ledger, damit der nächste Lauf vom neuen Stand ausgeht.

Die Warteschlange ist derzeit abgearbeitet: **487 hochgeladen, 345 fehlgeschlagen, 0 ausstehend** von 832 Katalogeinträgen. Das ist der echte Stand in `upload-progress.json`, zuletzt geschrieben am `2026-08-08T10:19:33.110Z`. Solange nichts aussteht, geben geplante Läufe eine No-op-Meldung aus und beenden sich, ohne die Gumroad-API aufzurufen.

> **Offizielle Links**
>
> - Website: [muhammertasci11.github.io/skillhub-daily-upload](https://muhammertasci11.github.io/skillhub-daily-upload/)
> - Code: [github.com/muhammertasci11/skillhub-daily-upload](https://github.com/muhammertasci11/skillhub-daily-upload)
> - Rohdaten: [`skills-index.json`](skills-index.json) · [`upload-progress.json`](upload-progress.json)
> - Workflow: [`.github/workflows/daily-upload.yml`](.github/workflows/daily-upload.yml)

## Warum SkillHub Daily Upload

- **Der Zustand ist eine Datei im Repository.** Es gibt keine Datenbank, keinen Server und keinen versteckten Cursor. Mit Katalog und Ledger vor Augen lässt sich die genaue Warteschlange als Mengendifferenz berechnen.
- **Jeder Skill wird als Checkpoint gesichert.** `saveProgress()` schreibt den Ledger nach jeder Anfrage neu, sodass ein Lauf, der auf halbem Weg abbricht, alles bereits Erledigte behält.
- **Das Werkzeug ist ehrlich bei leerer Warteschlange.** Eine abgearbeitete Warteschlange wird als abgearbeitet gemeldet — `--status` zeigt 0 ausstehend, `--dry-run` sagt, dass nichts aufgerufen würde, und die Upload-Schleife kehrt zurück, bevor sie eine HTTP-Anfrage erstellt. Sie behauptet nicht länger, alle 832 Skills seien hochgeladen worden.
- **Keine Abhängigkeiten.** Nur Node.js-Bordmittel: `fs`, `path`, `https`, `URLSearchParams`. `package.json` deklariert keine Abhängigkeiten, sodass der Installationsschritt in Actions nichts herunterzuladen hat.
- **Nur-Lese-Prüfungen sind kostenlos.** `--status` und `--dry-run` schreiben nie Dateien und rufen nie die Gumroad-API auf; ein Test stellt sicher, dass der Ledger Byte für Byte gleich bleibt.
- **Eine echte Testsuite.** Vierzehn `node:test`-Fälle decken Argumentauswertung, Ledger-Zusammenfassungen, die Formatierung von Status und Dry-Run, das Schreiben der Fortschrittsdatei, den Pfad der leeren Warteschlange und das CLI-Verhalten ab.

## Schnellstart

Erfordert **Node.js 18 oder neuer**. Ein `npm install` ist nicht nötig.

```bash
git clone https://github.com/muhammertasci11/skillhub-daily-upload.git
cd skillhub-daily-upload

npm run status     # Katalog- und Ledger-Summen, nur lesend
npm run dry-run    # Vorschau des nächsten Stapels, nur lesend
npm test           # 14 node:test-Fälle
```

Ein echter Upload erwartet ein Gumroad-Zugriffstoken als **Positionsargument**:

```bash
node daily-uploader.js "$GUMROAD_ACCESS_TOKEN"
```

PowerShell:

```powershell
node daily-uploader.js $env:GUMROAD_ACCESS_TOKEN
```

Das Skript selbst liest keine Umgebungsvariablen. In GitHub Actions kommt das Token aus dem Repository-Secret `GUMROAD_ACCESS_TOKEN` und wird vom Workflow auf der Kommandozeile übergeben.

> **Dieses Repository lädt gerade nichts hoch.** Ausstehend ist 0, also gibt selbst ein korrekt aufgerufener echter Lauf eine No-op-Meldung aus. Um einen tatsächlichen Upload auszuprobieren, brauchst du ein eigenes Gumroad-Token und mindestens einen ausstehenden Skill (siehe [Fehlgeschlagene Skills erneut versuchen](#fehlgeschlagene-skills-erneut-versuchen)).

## Der aktuelle Ledger

| Kennzahl | Anzahl | Hinweise |
|---|---:|---|
| Katalogeinträge | 832 | `skills-index.json` |
| Hochgeladen (im Katalog) | 487 | 58,5 % des Katalogs |
| Fehlgeschlagen (im Katalog) | 345 | 41,5 % des Katalogs |
| Ausstehend | 0 | in keiner der beiden Ledger-Listen |
| Rohe `uploaded`-Einträge | 488 | ein zusätzlicher Name, `TestA`, steht nicht im Katalog |
| Letzter Lauf | `2026-08-08T10:19:33.110Z` | `lastRun` in `upload-progress.json` |

`uploaded` und `failed` überschneiden sich in den aktuellen Daten nie, und jeder Katalogeintrag steht in genau einer der beiden Listen. `TestA` ist ein übrig gebliebener Fortschrittseintrag ohne passenden Eintrag in `skills-index.json`; die CLI zählt die Katalogzugehörigkeit (487) und meldet die Waise separat.

## So funktioniert es

```mermaid
flowchart TD
    C["cron 0 10 * * * UTC<br/>oder workflow_dispatch"] --> W["GitHub Actions<br/>Daily Gumroad Upload"]
    W --> L["skills-index.json und<br/>upload-progress.json laden"]
    L --> P{"Ausstehende Skills?"}
    P -- "0" --> N["No-op-Meldung ausgeben<br/>keine API-Anfrage"]
    P -- "1-10+" --> B["die ersten 10 ausstehenden<br/>in Katalogreihenfolge"]
    B --> U["POST /v2/products<br/>ein Skill nach dem anderen"]
    U -- "success + short_url" --> OK["Ordnernamen an uploaded hängen"]
    U -- "error / timeout / bad JSON" --> ER["Ordnernamen an failed hängen"]
    OK --> S["saveProgress nach jedem Skill<br/>dann 1,5 s warten"]
    ER --> S
    S --> M{"Weitere Skills im Stapel?"}
    M -- "ja" --> U
    M -- "nein" --> G{"Ledger geändert?"}
    G -- "ja" --> CM["Committen und pushen<br/>Update upload progress [skip ci]"]
    G -- "nein" --> E["Ende des Laufs"]
```

1. **Auslöser.** Der Workflow läuft nach `schedule: cron '0 10 * * *'` (10:00 UTC) und bei manuellem `workflow_dispatch`.
2. **Checkout.** `actions/checkout@v4` checkt den Standard-Branch aus; `actions/setup-node@v4` installiert Node 20. Der Workflow führt `npm install --omit=dev --ignore-scripts` aus (bei null Abhängigkeiten bewirkt das nichts) und danach `node daily-uploader.js ${{ secrets.GUMROAD_ACCESS_TOKEN }}`.
3. **Auswahl.** `summarize()` bildet Mengen aus `uploaded` und `failed`, filtert den Katalog auf Einträge, die in keiner von beiden stehen, und `runUpload()` schneidet die ersten 10 heraus. Ist der Ausschnitt leer, wird Folgendes ausgegeben:
   ```text
   No pending skills. 487 uploaded, 345 failed in a 832-entry catalog.
   Nothing to upload. Remove a skill from "failed" in upload-progress.json to retry it.
   ```
   und der Lauf kehrt vor jeder HTTP-Anfrage zurück.
4. **Anfrage.** Ein `POST https://api.gumroad.com/v2/products` pro Skill mit vier Formularfeldern: `access_token`, `name` (`MCP Skill: <name>`), `price` (`700`), `description` (`desc` oder `MCP integration skill for <name>`, falls leer). Die Anfrage hat ein Zeitlimit von 30 Sekunden.
5. **Protokollierung.** Eine Antwort zählt nur dann als Erfolg, wenn sie sich als JSON mit `success: true` und einer nicht leeren `product.short_url` parsen lässt; diese URL wird nach einem Haken geloggt. Alles andere — Nicht-2xx, Gumroad-Fehler-JSON, ungültiges JSON, Timeout — wird an `failed` gehängt und mit einem Kreuz geloggt. Der Ledger wird nach jedem Skill gespeichert, und die Schleife pausiert 1,5 Sekunden.
6. **Commit.** Wenn sich `upload-progress.json` geändert hat, committet der Workflow sie als `Update upload progress [skip ci]` und pusht mit dem `GITHUB_TOKEN` des Jobs. Da der Workflow nur auf `schedule` und `workflow_dispatch` reagiert, löst dieser Push ihn nicht erneut aus.

### Was der Zeitplan garantiert – und was nicht

- 10:00 UTC ist der Zeitpunkt, zu dem GitHub den Job *einplant*; geplante Läufe können später starten, besonders zu beliebten Zeiten.
- GitHub deaktiviert geplante Workflows in Repositorys, die 60 Tage lang keine Aktivität hatten. Der Workflow wurde am 30. Dezember 2026 nach einer Inaktivitäts-Deaktivierung wieder aktiviert; der aktuelle Stand steht im Actions-Tab.
- Eine abgearbeitete Warteschlange bedeutet, dass geplante Läufe sichere No-ops sind. Sie laufen trotzdem, geben die No-op-Meldung aus und enden mit Exit-Code 0.
- Die Workflow-Datei pinnt `actions/checkout@v4`, `actions/setup-node@v4` und Node 20. Diese Pins zu aktualisieren erfordert einen Push der Workflow-Änderung mit einem Token, das den `workflow`-Scope besitzt.

## Funktionen

| Funktion | Verhalten |
|---|---|
| Katalog | 832 Skills aus `skills-index.json`; jeder Eintrag hat `dirName`, `name` und eine nicht leere `desc` |
| Stapelgrenze | `DAILY_LIMIT = 10`, im Code festgelegt |
| Preis | `PRODUCT_PRICE = '700'` (Gumroad rechnet in Untereinheiten → 7,00 US$) |
| Taktung | 1,5 s Pause nach jedem Skill, egal ob Erfolg oder Fehler |
| Zeitlimit | 30 s pro Anfrage |
| Checkpointing | Ledger wird nach jedem Skill geschrieben, bei Erfolgen, Fehlern und Timeouts |
| Fehlerisolierung | Ein fehlgeschlagener Skill stoppt nie den restlichen Stapel |
| Wiederholungen | Keine automatischen; Namen aus `failed` entfernen, um ihn erneut einzureihen |
| Modi | echter Upload, `--status`, `--dry-run`, `--help` |
| Abhängigkeiten | keine — nur Node.js-18+-Bordmittel |
| Tests | 14 `node:test`-Fälle, `npm test` |
| Token | Positionsargument der CLI; Secret `GUMROAD_ACCESS_TOKEN` in Actions; nur im HTTPS-Formular-Body gesendet |

## Screenshots

| | |
|---|---|
| ![Startseite, Hero](docs/shots/landing-hero.png) | ![Startseite, Katalog](docs/shots/landing-catalog.png) |
| Startseite — redaktionelles Ledger-Design auf Englisch und Türkisch, mit hellem und dunklem Thema | Alle 832 echten Katalogeinträge, durchsuchbar und nach Ledger-Status filterbar |
| ![Statusausgabe im Terminal](docs/shots/status-terminal.png) | ![Dry-Run-Ausgabe im Terminal](docs/shots/dryrun-terminal.png) |
| `npm run status` — Katalog, hochgeladen, fehlgeschlagen, ausstehend, letzter Lauf und der Waisen-Hinweis | `npm run dry-run` — Vorschau des nächsten Stapels oder eine klare Meldung, wenn die Warteschlange abgearbeitet ist |
| ![Mobile Startseite](docs/shots/landing-mobile.png) | ![Animierte Terminal-Demo](docs/shots/demo.gif) |
| Die Startseite bei 390 px, ohne horizontales Überlaufen | Die auf der Startseite eingebettete Demo-Aufnahme |

Die Terminalaufnahmen stammen aus den echten Dateien von Commit `98d8592`. Die Startseiten-Screenshots wurden von der gebauten `docs/`-Site bei 1440×900 und 390×844 mit reduzierter Bewegung aufgenommen.

## Architektur

```text
skillhub-daily-upload/
├── daily-uploader.js            # CLI, Gumroad-Anfrage, Ledger-Logik (~311 Zeilen)
├── skills-index.json            # Katalog: 832 × { dirName, name, desc }
├── upload-progress.json         # Ledger: { uploaded[], failed[], lastRun }
├── package.json                 # Skripte, engines, keine Abhängigkeiten
├── test/
│   └── uploader.test.js         # 14 node:test-Fälle
├── .github/workflows/
│   └── daily-upload.yml         # Zeitplan + manueller Dispatch + Ledger-Commit
├── docs/                        # GitHub-Pages-Site (eigenständig, keine externen Anfragen)
│   ├── index.html               # Startseite: EN/TR, eingebetteter durchsuchbarer Katalog
│   ├── icon.png · og.png        # 512-px-Icon, 1200×630-Social-Card
│   ├── robots.txt · sitemap.xml · .nojekyll
│   └── shots/                   # echte Aufnahmen und demo.gif
├── CONTRIBUTING.md
├── SECURITY.md
└── LICENSE
```

### `skills-index.json`

```json
[
  {
    "dirName": "-21risk-automation",
    "name": "-21risk-automation",
    "desc": "Automate 21risk tasks via Rube MCP (Composio). Always search tools first for current schemas."
  }
]
```

`dirName` ist die Identität, die im Ledger verwendet wird. `name` ist der Anzeigename, der an Gumroad gesendet wird (64 von 832 Einträgen weichen von ihrem Ordnernamen ab). `desc` wird als Produktbeschreibung gesendet.

### `upload-progress.json`

```json
{
  "uploaded": ["acculynx-automation", "accredible-certificates-automation", "…"],
  "failed": ["active-campaign-automation", "addresszen-automation", "…"],
  "lastRun": "2026-08-08T10:19:33.110Z"
}
```

### `daily-uploader.js`

| Export | Zweck |
|---|---|
| `parseArgs(argv)` | Parst `--status`, `--dry-run`, `--help` und höchstens ein Token; lehnt unbekannte Flags und widersprüchliche Modi ab |
| `loadProgress(file)` / `saveProgress(progress, file)` | Liest mit Standardwerten; speichert hübsches JSON mit abschließendem Zeilenumbruch und aktualisiert `lastRun` |
| `getCatalog(file)` | Parst `skills-index.json` |
| `summarize(catalog, progress)` | Katalogzahlen, ausstehende Skill-Objekte, rohe Fortschrittszahlen und Waiseneinträge |
| `formatStatus` / `formatDryRun` / `formatHelp` | Menschenlesbare CLI-Ausgabe |
| `uploadProduct(skill, token)` | Einzelner form-kodierter POST mit Timeout; löst zu `short_url` auf oder lehnt ab |
| `runUpload(catalog, progress, token, file)` | Durchläuft den Stapel, speichert nach jedem Skill, gibt `{ uploaded, failed, remaining }` zurück |
| `main(argv)` | CLI-Einstiegspunkt; läuft nur, wenn die Datei direkt ausgeführt wird |

## Befehlsreferenz

| Befehl | Ruft Gumroad auf? | Schreibt Dateien? | Verhalten |
|---|---|---|---|
| `node daily-uploader.js --status` | Nein | Nein | Gibt Katalog, hochgeladen, fehlgeschlagen, ausstehend, letzten Lauf und Waisenhinweise aus, danach einen Hinweis zum nächsten Schritt |
| `node daily-uploader.js --dry-run` | Nein | Nein | Gibt Summen und entweder die nächsten bis zu 10 Skills oder die Meldung zur leeren Warteschlange aus |
| `node daily-uploader.js --help` | Nein | Nein | Nutzung, Dateien und Hinweise zum Token |
| `node daily-uploader.js <token>` | Nur wenn ausstehend > 0 | Ja | Lädt bis zu 10 ausstehende Skills hoch und speichert nach jedem |
| `npm run status` / `npm run dry-run` / `npm test` | Nein | Nein | Paket-Skript-Kurzformen |
| `node --check daily-uploader.js` | Nein | Nein | Syntaxprüfung |

Tatsächliche `--status`-Ausgabe in diesem Stand:

```text
SkillHub Daily Upload — status

  Catalog    832 skills
  Uploaded   487 in catalog (488 progress records)
  Failed     345 in catalog (345 progress records)
  Pending    0
  Last run   2026-08-08T10:19:33.110Z
  Note       1 uploaded record(s) not in the catalog: TestA

No pending skills. To retry a failed skill, remove it from "failed" in upload-progress.json.
```

Exit-Codes: `0` für `--status`, `--dry-run`, `--help` und abgeschlossene Läufe (einschließlich leerer No-ops); `1` für unbekannte Flags, widersprüchliche Modi, mehr als ein Positionsargument oder ein fehlendes Token. Laufzeitfehler werden pro Skill protokolliert, statt den Stapel abzubrechen.

## Die Gumroad-Anfrage

```http
POST /v2/products HTTP/1.1
Host: api.gumroad.com
Content-Type: application/x-www-form-urlencoded
Content-Length: <aus dem kodierten Body berechnet>

access_token=<GUMROAD_ACCESS_TOKEN>&name=MCP+Skill%3A+<name>&price=700&description=<desc>
```

- `price=700` steht in Gumroads kleinster Währungseinheit, also **7,00 US$**.
- `name` ist genau `MCP Skill: ${skill.name}`.
- `description` ist `skill.desc`; wäre sie leer, fällt der Code auf `MCP integration skill for ${skill.name}` zurück. Jeder Katalogeintrag hat derzeit eine Beschreibung.
- Der Body wird mit `URLSearchParams` gebaut, Namen und Beschreibungen werden also form-kodiert.
- Erfolg erfordert gültiges JSON, einen wahren Wert bei `json.success` und eine vorhandene `json.product.short_url`. Eine JSON-Fehlermeldung erscheint als `Error: <message>`; ein Nicht-JSON-Body wird zu `Invalid response (HTTP <code>): <first 100 chars>`; ein Timeout wird zu `Request timed out after 30s`.

## Fehlgeschlagene Skills erneut versuchen

Fehlgeschlagene Skills werden nie automatisch wiederholt. Die Kontrolle liegt bei der Ledger-Datei:

1. Öffne `upload-progress.json`.
2. Entferne den Ordnernamen aus `"failed"` (oder ersetze das ganze Array durch `[]`, um alle 345 wieder einzureihen).
3. Der nächste Lauf behandelt entfernte Namen als ausstehend und nimmt die ersten zehn in Katalogreihenfolge.

Es gibt kein `--limit`-Flag; die Stapelgrenze ist die Konstante `DAILY_LIMIT`. Ein Fehlergrund wird nicht gespeichert: Fehlertext geht nur auf stdout/stderr des Laufs, der ihn getroffen hat, und alte Actions-Logs verfallen. Auch der Schutz vor Duplikaten ist nicht absolut: Stirbt der Prozess, nachdem Gumroad ein Produkt erstellt hat, aber bevor `saveProgress()` läuft, sendet der nächste Lauf diesen Skill erneut, denn die Anfrage nutzt keinen Idempotenzschlüssel und fragt keine vorhandenen Produkte ab.

## Tests

```bash
npm test
# 14 Tests, 14 bestanden
```

Die Suite nutzt `node:test` und `node:assert/strict`. Sie deckt ab:

- Argumentauswertung: Status, Dry-Run, Hilfe, ein Token, widersprüchliche Modi, unbekannte Flags, mehrere Tokens;
- `summarize()`: Katalogzahlen, Vorrang von uploaded vor failed, Durchreichen von lastRun, verwaiste uploaded- und failed-Einträge;
- `formatStatus()` / `formatDryRun()` / `formatHelp()`: Ausgabe bei leerer vs. gefüllter Warteschlange, Ausschnitt des nächsten Stapels, Meldung zur Schreibgarantie;
- Fortschritts-E/A: Standardwerte für fehlende Datei, Speicherformat, abschließender Zeilenumbruch, aktualisiertes `lastRun`;
- `runUpload()`: leere Warteschlange liefert Nullen zurück, ohne Netzwerk oder Platte anzufassen;
- CLI-Subprozess-Prüfungen: `--status` und `--dry-run` lassen `upload-progress.json` Byte für Byte identisch; fehlendes Token und unbekannte Flags enden mit Exit-Code 1.

Die Tests laufen lokal. Ein CI-Workflow ist noch nicht eingecheckt; siehe [Roadmap](#roadmap).

## FAQ

<details>
<summary><strong>Lädt gerade irgendetwas hoch?</strong></summary>

Nein. Ausstehend ist 0. Geplante Läufe geben die No-op-Meldung aus und rufen Gumroad nicht auf. Das ändert sich nur, wenn ein fehlgeschlagener Eintrag aus `"failed"` entfernt wird oder der Katalog einen Eintrag ohne Ledger-Datensatz bekommt.
</details>

<details>
<summary><strong>Warum gibt es 345 fehlgeschlagene Einträge und 0 ausstehende?</strong></summary>

Jeder Katalogeintrag, der nicht in `uploaded` steht, ist in `failed` vermerkt. Da der Uploader Fehler nicht von sich aus wiederholt, bleibt in der Ausstehend-Menge nichts übrig. Die `failed`-Liste ist der einzige Datensatz dieser Versuche; die Fehlermeldungen wurden in die Job-Logs gedruckt und nicht im JSON gespeichert.
</details>

<details>
<summary><strong>Was ist <code>TestA</code>?</strong></summary>

Ein uploaded-Eintrag in `upload-progress.json`, zu dem es keinen passenden Eintrag in `skills-index.json` gibt. Das rohe `uploaded`-Array hat daher 488 Namen, während 487 Katalogeinträge hochgeladen sind. `--status` meldet die Waise in einer eigenen Zeile, und die Startseite zeigt 488 rohe Einträge neben 487 Uploads im Katalog.
</details>

<details>
<summary><strong>Wie starte ich alle fehlgeschlagenen Uploads neu?</strong></summary>

Setze `"failed": []` in `upload-progress.json`, committe die Änderung und lass den Zeitplan laufen — oder starte den Workflow im Actions-Tab manuell. Alle 345 Einträge werden ausstehend und in Läufen zu je zehn abgearbeitet. Stelle vorher sicher, dass dein Gumroad-Token gültig und das Secret gesetzt ist.
</details>

<details>
<summary><strong>Kann derselbe Skill zweimal hochgeladen werden?</strong></summary>

Ja, in einem engen Zeitfenster. Gespeichert wird nach Abschluss jeder Anfrage, nicht davor, und es wird kein Idempotenzschlüssel gesendet. Wenn Gumroad das Produkt erstellt und der Prozess dann vor dem Ledger-Schreiben abbricht, bleibt der Skill ausstehend und der nächste Lauf versucht es erneut. Doppelte Namen müssten dann von Hand in Gumroad bereinigt werden.
</details>

<details>
<summary><strong>Garantiert der Cron einen Lauf um 10:00 jeden Tag?</strong></summary>

Nein. `0 10 * * *` ist UTC, und GitHub kann geplante Workflows verzögern. Außerdem deaktiviert GitHub Zeitpläne nach 60 Tagen ohne Repository-Aktivität; der Workflow wurde am 30. Dezember 2026 wieder aktiviert. Mit `workflow_dispatch` kannst du ihn jederzeit starten, sofern der Workflow aktiviert ist.
</details>

<details>
<summary><strong>Warum steht im Workflow-Commit <code>[skip ci]</code>?</strong></summary>

Das ist eine Konvention, um CI-Systemen zu sagen, dass sie für den Fortschritts-Commit nicht laufen sollen. Der Workflow dieses Repositorys reagiert nur auf `schedule` und `workflow_dispatch`, der Push würde ihn also ohnehin nicht auslösen. Ein künftiger CI-Workflow mit `push`-Trigger sollte `[skip ci]`-Commits oder reine Fortschrittsänderungen ausdrücklich ignorieren.
</details>

<details>
<summary><strong>Wie wird das Token behandelt?</strong></summary>

Das Token wird nie im Repository gespeichert. Der Workflow reicht das Secret `GUMROAD_ACCESS_TOKEN` als CLI-Argument ein, und das Skript sendet es im HTTPS-Formular-Body an `api.gumroad.com`. Das Skript gibt das Token nicht aus. GitHub maskiert registrierte Secrets in Logs, aber vermeide Läufe mit einem Token in einer Shell, deren Befehlsverlauf oder Prozessliste du nicht kontrollierst.
</details>

<details>
<summary><strong>Warum ist der Preis 700?</strong></summary>

Gumroads API erwartet Preise in der kleinsten Währungseinheit, `700` sind also 7,00 US$. Es ist die Konstante `PRODUCT_PRICE` in `daily-uploader.js`. Eine Änderung ist eine Code-Änderung und betrifft nur Anfragen nach der Änderung; bestehende Produkte behalten ihren Preis.
</details>

<details>
<summary><strong>Kann ich es mit einem anderen Katalog verwenden?</strong></summary>

Ja, wenn es ebenfalls eine Gumroad-Produktliste ist. Ersetze die beiden JSON-Dateien mit denselben Formen, lass das Skript im selben Verzeichnis (die Pfade sind relativ zu `__dirname`) und passe bei Bedarf die Konstanten für Endpunkt, Preis oder Stapelgrenze an. Führe danach `npm test` aus: Einige Tests lesen den echten Katalog und Ledger nur für CLI-Prüfungen, während die Unit-Tests synthetische Fixtures verwenden.
</details>

## Roadmap

- Einen kurzen Fehlergrund neben jedem fehlgeschlagenen Skill aufzeichnen (zum Beispiel `{ "dirName": "…", "error": "…" }`) statt eines nackten Namens, mit Migration für die 345 vorhandenen Einträge.
- Ein optionales Flag `--limit N` ergänzen, während der Standard des Workflows bei 10 bleibt.
- Einen CI-Workflow einchecken, der bei Pushes `node --check` und `npm test` ausführt, und den Upload-Workflow auf aktuelle `actions/checkout`- / `actions/setup-node`-Releases heben, sobald ein Token mit `workflow`-Scope verfügbar ist.
- Eine Dry-Run-Absicherung gegen doppelte Namen ergänzen, indem optional vorhandene Gumroad-Produkte vor dem Upload aufgelistet werden.

## Mitwirken

Issues und Pull Requests sind willkommen. Lies zuerst [CONTRIBUTING.md](CONTRIBUTING.md) — dort stehen lokale Einrichtung, Testbefehl und die Regeln für Katalog und Ledger. Sicherheitsmeldungen folgen [SECURITY.md](SECURITY.md).

## Sprachen

- **English** — [README.md](README.md)
- **Türkçe** — [README.tr.md](README.tr.md)
- **Deutsch** — diese Datei

Die Startseite unter [muhammertasci11.github.io/skillhub-daily-upload](https://muhammertasci11.github.io/skillhub-daily-upload/) ist zweisprachig (Englisch / Türkisch) und wechselt die Sprache ohne Neuladen.

## Autor

**Muhammer Taşçı** — Softwareentwickler, Student der Mechatronik.

- Website: [muhammertasci11.github.io](https://muhammertasci11.github.io/)
- GitHub: [@muhammertasci11](https://github.com/muhammertasci11)

## Lizenz

MIT — siehe [LICENSE](LICENSE).
