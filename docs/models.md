# Comparativa de models i servidors (T8)

Es compara la mateixa tasca amb dos models, des del mateix commit de partida (`f68a825`) i amb el mateix flux d'agents (`/next-task`, amb `orchestrator`, `programmer` i `reviewer`).

## La tasca de prova

`tasks/T08-late-total-header.md`: afegir a la capçalera de la pàgina el total de lliuraments tard (`getLateTotal(data)` i el text «Lliuraments tard: N»). És una tasca petita: un canvi a la lògica, un a la pàgina i els seus tests.

## Models comparats

| | `ieti-agents/active-model` | `opencode/big-pickle` |
|---|---|---|
| Servidor | Proxy del curs (`https://agents.ieti.site/v1`) | Allotjat per OpenCode |
| Paràmetres i quantització | No publicats pel servidor | No publicats |
| Context configurat | 75000 tokens de context i 8192 de sortida (dades del panell del servidor) | El de la configuració per defecte d'OpenCode |
| Branca de la prova | `t8-active-model` | `t8-big-pickle` |
| Commit | `2c10d66` | `d296469` |
| Tokens consumits (`opencode stats --models`) | Uns 2 milions, 148 passos. És una xifra inflada: l'estadística acumulada inclou un test de fum i una prova invàlida aturada a mig camí | Uns 1,0 milions i 44 passos, calculats restant l'estadística d'abans i d'ara |
| Temps aproximat | 512 s (8,5 min) | 414 s (6,9 min) |
| Tests a la primera | Sí | Sí |
| Intents | 1 | 1 |
| `npm test` després de la prova | 51 correctes, 0 fallits | 51 correctes, 0 fallits |
| Canvi al codi | 6 fitxers, +74 −1 línies | 6 fitxers, +117 −3 línies |

Notes:

- El panell del servidor (`agents.ieti.site`) marca, per al 14/12, 183 crides i 2.548.512 tokens. Aquest total inclou el test de fum i la prova aturada, així que no serveix per separar els dos models. El context de `deepseek-flash` és de 90000 tokens i la sortida màxima, de 8192; no s'ha provat.
- El revisor va validar els quatre criteris d'acceptació amb tots dos models. Amb `big-pickle` va fer observacions menors, no bloquejants, sobre accessibilitat de la capçalera.
- `big-pickle` va escriure un 50 % més de codi per a la mateixa tasca.
- Cada model s'ha provat una sola vegada. Les diferències de temps i de tokens són massa petites per ser concloents.
- Les dues branques de prova són a GitHub: [`t8-active-model`](https://github.com/xtartera/lliuraments/tree/t8-active-model) i [`t8-big-pickle`](https://github.com/xtartera/lliuraments/tree/t8-big-pickle). A `main` la T08 continua `[ready]`, perquè la implementació només és a les branques.
- No s'ha provat cap model local: Ollama no és instal·lat, i l'ordinador té 15 GB de RAM i només una gràfica integrada.

## Memòria dels pesos i KV cache

No s'ha fet. No hi ha accés als logs d'arrencada del servidor de vLLM, de manera que no es poden llegir la memòria dels pesos ni la de la KV cache.

## Servidors de velocitat en equips petits (opcional)

No s'ha fet. L'equip no és un Mac amb Apple Silicon ni un DGX Spark, i no té una gràfica de 12 GB o més.

## Conclusió

- Amb una tasca petita, els dos models l'han resolta a la primera amb els tests en verd, de manera que per a tasques petites i repetitives qualsevol dels dos serveix; `big-pickle` ha estat una mica més ràpid i ha gastat menys tokens.
- Amb aquesta prova no es pot dir quin és millor per a tasques complexes: no n'hi ha cap de complexa, i només hi ha una execució per model.
- Per decidir-ho caldria repetir la prova amb una tasca més gran, amb més execucions per model i amb el context i la quantització reals de cada servidor.
