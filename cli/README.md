# Lliuraments CLI

Programa de línia de comandes, independent de l'aplicació web. Requereix Node.js 20 o superior i no té dependències.

## Configuració

La configuració es llegeix de `cli/settings.env`. Aquest fitxer no es desa a git: si no el teniu, copieu `settings.env.example` amb el nom `settings.env` i escriviu-hi la vostra clau a `OPENAI_API_KEY`. No poseu mai la clau a `settings.env.example`.

## Execució

```bash
cd cli
npm start -- "question"
```

Escriviu la pregunta entre cometes, en català, castellà o anglès. Per exemple:

```bash
npm start -- "Quantes pràctiques ha lliurat tard en Marc?"
```

El programa envia la pregunta al model, executa les funcions que demani sobre `data/lliuraments.json` i li retorna els resultats fins que dona la resposta final, amb un màxim de 5 crides al model. Mentrestant, mostra cada pas per pantalla.
