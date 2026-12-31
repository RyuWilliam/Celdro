---
name: commit-pequeno
description: Cómo avanzar y commitear en Celdro en pasos pequeños y seguros. Úsala siempre que se vaya a hacer un commit, abrir un PR o publicar cambios en main.
---

# Commits pequeños en Celdro

El objetivo es que cada commit cuente **una sola cosa**, se entienda leyendo
el mensaje y se pueda revertir sin arrastrar medio proyecto.

## Antes de commitear

1. `npm test` en verde (la CI corre lo mismo y bloquea el deploy si falla).
2. `node --check <archivo>` si tocaste archivos del navegador que no importan
   las pruebas (vistas, `main.js`, red).
3. Revisa `git status` y `git diff --staged`: no debe haber archivos basura,
   `node_modules`, ni cambios de depuración (logs, ids a mano, listas
   recortadas para forzar un juego…).
4. Prueba en el navegador si cambiaste interfaz: `npm start` →
   http://localhost:8080 (modo local para UI y flujo de rondas).

## Cómo partir un cambio grande

- Separa **lógica** de **interfaz**: primero reglas + pruebas, luego vista.
- Separa **documentación** de **código**.
- Si un microjuego nuevo es grande: commit 1 reglas + pruebas, commit 2 vista +
  registro, commit 3 estilos si son muchos.
- Un arreglo de un bug que descubriste de paso va en su propio commit aparte.

## Mensajes (Conventional Commits, en inglés)

```
feat: add stop microgame rules and tests
fix: keep focus while typing stop words
test: cover draw result in session
docs: document microgame contract
ci: deploy party server from main
refactor: extract verdict helpers in stop
chore: update gitignore
```

- Imperativo, minúscula, sin punto final, ≤ 72 caracteres en la primera línea.
- Cuerpo opcional solo si el *porqué* no es obvio.
- Un commit que no cambia comportamiento no usa `feat` ni `fix`.

## Flujo

- Ramas cortas (`feat/nombre-corto`, `fix/nombre-corto`) para cosas medianas;
  cambios de una sola pieza pueden ir directos a `main`.
- `git add` de archivos concretos (evita `git add -A` si hay cosas sueltas).
- Al llegar a `main`, GitHub Actions corre CI (~20 s) y publica en Pages
  automáticamente. Si el push era directo y la CI falla, arregla o revierte
  cuanto antes; no dejes `main` rojo.
- El servidor de salas (`party/`) se despliega a mano con
  `npm run deploy:party` cuando cambie.
