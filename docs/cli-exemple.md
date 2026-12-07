# Exemple de l'eina de línia de comandes

Una pregunta feta a l'eina amb el model del curs. La comparació amb un model local no s'ha fet.

## Pregunta

```bash
npm start -- "Quantes pràctiques té pendents la Júlia?"
```

## Model del curs

Configuració: `OPENAI_MODEL="active-model"` a `https://agents.ieti.site/v1/chat/completions`.

Crides a funcions:

1. `get_student_by_name({ "name": "Júlia" })`
2. `get_pending_practices({ "studentId": 5 })`

Resposta:

> La Júlia Ferrer (Grup Web A) té **1 pràctica pendent**:
>
> - **HTML basics** — lliurament previst el **28/11/2026**
>
> Si vols, et puc dir també quantes en té lliurades (a temps o amb retard).

Ha fet 3 crides al model i ha trigat uns 23 segons. La resposta coincideix amb `data/lliuraments.json`.

## Model local (Ollama)

**No provat.** Ollama no està instal·lat i aquesta part de la pràctica no s'ha fet. Per això no hi ha cap resposta del model local.

## Què canvia d'un model a l'altre

Sense l'execució local no es pot fer la comparació.
