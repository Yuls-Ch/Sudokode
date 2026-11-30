# Sudokode

Generador y resolvedor de Sudoku **web** para el curso *Análisis de Algoritmos
y Estrategias de Programación*.

La aplicación publicada es 100 % estática (HTML + CSS + JavaScript), funciona
en el navegador sin backend y está lista para **Firebase Hosting**. El motor
incluye backtracking, MRV y propagación de restricciones; la interfaz resuelve
con propagación + MRV y genera tableros con **solución única verificada**.

`core/` contiene la misma lógica en Python como implementación de referencia y
para validar los algoritmos con pruebas. **La web no ejecuta Python**: el motor
que usa el navegador es `web/js/engine.js`.

## Demo

- Generar tableros por dificultad: Fácil 40, Medio 32 y Difícil 26 pistas.
- Cada puzzle se genera comprobando que tenga **exactamente una solución**.
- Resolver el tablero y ver los nodos, retrocesos y tiempo utilizados.
- Validar filas, columnas y subcuadrículas con las celdas en conflicto marcadas.
- Verificar la **multiplicidad** de un tablero con conteo de soluciones y corte
  en 2.
- Jugar con teclado o mouse, deshacer, borrar, cronómetro y guardado automático
  en `localStorage`.

## Estructura

```text
Sudoku/
├── web/                        # Aplicación final (carpeta que se despliega)
│   ├── index.html
│   ├── css/styles.css
│   ├── js/
│   │   ├── engine.js           # reglas, solver, generador y conteo
│   │   └── app.js              # interfaz y estado de la partida
│   ├── assets/icon.svg
│   └── manifest.webmanifest
├── core/                       # Implementación Python de referencia
│   ├── board.py
│   ├── rules.py
│   ├── constraints.py
│   ├── solver.py
│   └── generator.py
├── tests/
│   ├── engine.test.js          # pruebas del motor web
│   ├── test_core.py            # pruebas Python
│   ├── test_solver.py
│   └── test_constraints.py
├── main.py                     # servidor local alternativo
├── firebase.json               # configuración de Firebase Hosting
├── .firebaserc                 # proyecto por defecto (cambiar por el propio)
├── requirements.txt
└── README.md
```

> Solo se despliega `web/`. `core/` y `tests/` quedan fuera de la publicación.
> Los prototipos anteriores de Tkinter y Flask se conservan fuera de este
> repositorio, como respaldo. El informe y la documentación académica también
> se mantienen fuera del repositorio.

## Ejecutar en local

No hace falta instalar dependencias para la web. Desde la raíz del proyecto:

```powershell
python -m http.server 8000 --directory web
```

Abrir <http://127.0.0.1:8000/>. También se puede usar cualquier servidor
estático, por ejemplo:

```powershell
npx serve web
```

No abras `web/index.html` con doble clic si el navegador bloquea módulos o el
manifest; usá un servidor local.

## Pruebas

Requiere Node.js 18 o superior para el motor web y Python con `pytest` para la
implementación de referencia.

```powershell
node --test tests/engine.test.js
.venv\Scripts\python.exe -m pytest -q
```

## Algoritmos

| Enfoque | Qué hace | Web | Python |
| --- | --- | --- | --- |
| Backtracking clásico | Recorre la primera casilla vacía y prueba 1..9 con retroceso. | `resolverBacktracking` | `solver.resolver` |
| MRV | Elige la casilla con **menos candidatos**; reduce la ramificación. | `resolverMRV` | `solver.resolver(..., "mrv")` |
| Propagación + MRV | Asigna *naked singles* y *hidden singles*, elimina candidatos de vecinos y después ramifica con MRV. | `propagar` + `resolverPropagacion` | `constraints.resolver_propagacion` |
| Generación | Llena un tablero completo al azar y quita pistas comprobando unicidad en cada paso. | `generarCompleto` / `generarPuzzle` | `generator.generar_puzzle` |
| Conteo de soluciones | Cuenta con corte temprano (`límite = 2`) para detectar ambigüedad. | `contarSoluciones` | `solver.contar_soluciones` |

## Publicar en Firebase

1. Instalar la CLI y autenticarse:

```powershell
npm install -g firebase-tools
firebase login
```

2. Vincular el proyecto de Firebase:

```powershell
firebase use --add
```

3. Probar en local:

```powershell
firebase emulators:start --only hosting
```

4. Desplegar:

```powershell
firebase deploy --only hosting
```

`firebase.json` publica únicamente la carpeta `web/`. El proyecto de ejemplo en
`.firebaserc` (`sudokode-app`) debe reemplazarse por el proyecto real o
vincularse con `firebase use --add`.
