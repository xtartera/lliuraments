# Lliuraments

Lliuraments és una aplicació web perquè un docent faci el seguiment dels lliuraments de pràctiques d'una classe. S'executa al mateix ordinador amb Node.js i s'utilitza des del navegador.

## Què s'hi pot fer

- Veure una taula amb els alumnes (ordenats per nom) i les pràctiques (ordenades per data límit).
- Consultar l'estat de cada lliurament: **Lliurat** (fins a la data límit, inclosa), **Tard** (després) o **Pendent**.
- Afegir, editar i esborrar alumnes i pràctiques. En esborrar-los, també s'esborren els seus lliuraments.
- Registrar un lliurament amb la seva data i desfer-lo, amb confirmació prèvia.
- Veure, per a cada alumne, quantes pràctiques ha lliurat (incloses les lliurades tard), quantes ha lliurat tard i quantes té pendents.
- Veure, per a cada pràctica, el percentatge d'alumnes que l'han lliurada i els dies que queden fins a la data límit.

## Requisits

- [Node.js](https://nodejs.org/) 20.11 o posterior. El projecte s'ha provat amb la versió 24.15.

No hi ha cap dependència ni cap pas de compilació, de manera que no cal executar `npm install`.

## Engegar l'aplicació

Des de la carpeta del projecte:

```bash
npm start
```

Després, obriu <http://localhost:3000> al navegador. El servidor no escriu cap missatge en arrencar: deixeu el terminal obert mentre feu servir l'aplicació i atureu-lo amb `Ctrl + C`.

Per fer servir un altre port, definiu la variable d'entorn `PORT`. Per exemple, a PowerShell:

```powershell
$env:PORT = 3001; npm start
```

## Executar les proves

```bash
npm test
```

S'executen amb el sistema de proves de Node.js. Les proves de l'API treballen amb una còpia temporal de les dades i no modifiquen `data/lliuraments.json`.

## Estructura de carpetes

```text
.
├── server.js              # Servidor: fitxers de la web i API
├── package.json           # Ordres npm start i npm test
├── data/
│   └── lliuraments.json   # Dades de l'aplicació
├── webs/
│   ├── index.html         # Pàgina
│   ├── styles.css         # Estils
│   ├── main.js            # Codi de la pàgina i crides a l'API
│   └── lliuraments.js     # Lògica compartida per la pàgina i el servidor
├── tests/
│   ├── lliuraments.test.mjs   # Proves de la lògica
│   └── api.test.mjs           # Proves de l'API
├── tasks/                 # Tasques del desenvolupament, amb els criteris d'acceptació
├── .agents/               # Agents, ordres i habilitats d'OpenCode
├── AGENTS.md              # Regles per als agents
├── PLAN.md                # Pla d'implementació i estat de les tasques
└── opencode.json          # Configuració d'OpenCode
```

## Dades

Les dades es desen a `data/lliuraments.json`, en tres llistes. El repositori inclou dades d'exemple, i cada canvi fet a l'aplicació modifica aquest fitxer.

```json
{
  "practices": [
    { "id": 1, "title": "HTML basics", "dueDate": "2026-11-28" }
  ],
  "students": [
    { "id": 1, "name": "Aina Soler", "group": "Web A" }
  ],
  "deliveries": [
    { "studentId": 1, "practiceId": 1, "date": "2026-11-27" }
  ]
}
```

- Els identificadors són nombres enters positius.
- Al fitxer, les dates tenen el format `AAAA-MM-DD`. A la pàgina es mostren i s'escriuen com a `DD/MM/AAAA`.
- Cada lliurament relaciona un alumne amb una pràctica. Els estats, els recomptes, els percentatges i els dies restants no es desen: es calculen.

## API

| Mètode i ruta | Cos de la petició | Acció |
|---|---|---|
| `GET /api/data` | — | Retorna totes les dades |
| `POST /api/students` | `{ "name", "group" }` | Afegeix un alumne |
| `PUT /api/students` | `{ "id", "name", "group" }` | Modifica un alumne |
| `DELETE /api/students` | `{ "id" }` | Esborra un alumne i els seus lliuraments |
| `POST /api/practices` | `{ "title", "dueDate" }` | Afegeix una pràctica |
| `PUT /api/practices` | `{ "id", "title", "dueDate" }` | Modifica una pràctica |
| `DELETE /api/practices` | `{ "id" }` | Esborra una pràctica i els seus lliuraments |
| `POST /api/deliveries` | `{ "studentId", "practiceId", "date" }` | Registra un lliurament |
| `DELETE /api/deliveries/:studentId/:practiceId` | — | Desfà un lliurament |

Els cossos són JSON, d'un màxim de 100 kB, i les dates s'hi envien com a `AAAA-MM-DD`. Una escriptura correcta respon `200` amb totes les dades actualitzades. Els errors tenen la forma `{ "error": "missatge" }`: `400` si les dades o la petició no són vàlides (també si el lliurament ja està registrat), `404` si la ruta o l'element no existeix i `500` si el servidor no pot completar la petició.

## Avís: ús local i dades d'alumnes

Aquesta és una eina **per a un sol usuari i sense inici de sessió**, pensada per executar-se a l'ordinador del docent. **No la publiqueu a internet amb dades reals d'alumnes.**

- Qualsevol persona que pugui accedir al servidor pot veure, modificar i esborrar totes les dades.
- El servidor no es limita a `localhost`: mentre està engegat, altres equips de la mateixa xarxa poden arribar a connectar-s'hi, segons la configuració del tallafoc. Feu-lo servir en una xarxa de confiança i atureu-lo quan acabeu.
- `data/lliuraments.json` està inclòs al control de versions. Si hi poseu dades reals, vigileu de no pujar-les a cap repositori.

## Desenvolupament amb agents

El projecte es desenvolupa amb agents d'[OpenCode](https://opencode.ai/). Les regles que segueixen són a [AGENTS.md](AGENTS.md).
