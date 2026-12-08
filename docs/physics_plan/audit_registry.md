# Audit source: the registry and the agent API

The report of the subagent that read the specs, the descriptions, the store, the presets, `scene_api.ts`, `agent_values.ts`, `film.ts`, `mcp/`, the `space-scene` skill with `knobs.md`, `audit.mjs` and the friction log, on 07.12.2026 at commit `9043e5a`, as it was delivered, in Russian.
It is source material for `docs/physics_plan.md`, whose packages cite its findings by the numbers they have here.

- Line numbers are those of that commit: go by the symbol.
- «прочитано», [код]: read in the code. «вывод», [вывод]: inferred, to be confirmed before a fix.
- What the plan corrects in it is listed in the plan under "Corrections to the sources".

---

Все пути ниже даны от корня репозитория.

Что читал: реестры, API, MCP-сервер, `audit.mjs`, хук, `friction.md` целиком. `knobs.md` — выборочно (шапка, разделы, таблица «Nature», 15 строк с умолчаниями), `docs/scene.md` — по лидам абзацев, `bench.mjs` и `film_script.ts` не разбирал. Свои подсчёты делал в памяти, без записи файлов. `audit.mjs` запустил один раз: проблем нет, но он пишет и удаляет временный бандл в системной temp-папке (вне репозитория). Оценки в токенах — символы / 3,8.

Реестр: 676 слайдеров (3 из них выбор), 8 булевых, 42 цвета, 2 формы, 1 текст, 5 прочих — 734 ключа, 4 пресета.

Трения: 77 записей, 49 со «Still missing». Раскладка моя (вывод): жизненный цикл worktree, dev-сервера и экрана — 13; состояние live-страницы и режима фильма — 11; ручка не действует или связана с другой — 11; числа из сцены — 10; замеры на занятой карте — 7; инструмент молчит или не объясняет — 7; ремесло кадра — 6; слои поверх кадра — 5; браузер ради данных — 3; озвучка — 3; копии в клипах — 2.

## Находки по весу

**1. Машинной схемы настроек нет: единица, категория, зависимости и «реальное значение» живут в прозе**
- `src/lib/scene_api.ts:93`, `src/lib/simulation_specs.ts:14-34`, `mcp/space_mcp.mjs:628-635`.
- `describe()` отдаёт key, label, value, default, min, max, step, hint, description. Единица зашита в функцию `format` и наружу не идёт; полей категории, зависимости и реального значения нет.
- `SKILL.md:172` и `knobs.md:11` обещают из `describe` «unit … real-physics anchor».
- Размер: полный `describe()` — 366 240 символов (около 95 тыс. токенов); `space_describe` без фильтра — 67 571 (около 18 тыс.).
- Фильтр — подстрока по ключу, имени и описанию: `describe('ring')` даёт 172 слайдера (54 по ключу или имени), около 115 тыс. символов; `orbit` из примера `SKILL.md:157` — 105 и 81 тыс.
- Статические данные идут через headless Chrome и собранный `dist/`.
- Практика: типизированные поля `unit`, `kind`, `category`, `gate`, `mode`, `real`, `related`; JSON-схема из Node; выборка по категории, ключам и полям.
- «прочитано в коде»

**2. Зависимости между ручками агент узнаёт из текста или из пустого кадра**
- `src/lib/settings_categories.ts:19,37-59`, `src/lib/film.ts:1673,1684,1694`, `src/lib/film.ts:2309`.
- В описаниях «does nothing» — 91, «In 3D» — 62, «flat mode» — 51.
- Данными есть только `on` у 24 из 28 категорий, и оно служит точке на вкладке, в API не выходит.
- Планировщик знает три связи (стилизованная линза, pan без zoom, спутник без `companionSize`); `set()` о бездействующей ручке молчит.
- Уже разошлось: рецепт `FILM_GUIDE` «Curved space sheet» ставит `gridTilt` без `threeD: false`, а в 3D (по умолчанию) `gridTilt` не действует.
- Практика: `gate` и `mode` в спеке; `set` и `check` возвращают `inert: [{ key, because }]`; рецепты гида прогоняет аудит.
- «прочитано в коде»

**3. Физическое состояние не читается, автоматических проверок законов нет**
- `src/lib/scene_api.ts:197-206`, интерфейс `Scene` в `src/lib/scene.ts`, `package.json:6-11`, `CLAUDE.md:19-27`.
- `readout()` — fps, настройка `numParticles`, пауза. `Scene` наружу даёт `time`, `speed`, `ringdown`, `holeShiftX/Y`. Зазор пары, орбиты звёзд, число вещества на орбите, момент и энергия недоступны.
- Тест-раннера, CI и git-хуков нет.
- `scripts/light_front_check.mjs` печатает таблицу без порога и кода выхода.
- `step_lab.js` — один сценарий (кольцо у плоской дыры: края, средний радиус, момент), только в dev-странице через chrome-devtools.
- Для `kerr_trace.ts`, `disc_trace.ts`, `ray_image.ts`, `orbiters.ts`, `companion.ts` проверок нет.
- Изменение закона должно только build и lint; шейдеры — строки. В хвосте `friction.md` запись 2026-11-28: шейдер не собрался, сообщили только «its shaders did not build».
- Практика: `space.measure()` (радиальный профиль, зазор, элементы орбит, счётчики, L и E); `pnpm test` в Node и headless с инвариантами: ISCO на 3 r_s, прецессия 6πGM/(c²a(1−e²)), время спирали, луч против `kerr_trace`; компиляция шейдеров в аудите.
- «прочитано в коде»; вывод о build и lint на некомпилируемом шейдере — «вывод».

**4. Один закон в нескольких реализациях, синхронность держит только текст**
- `docs/scene.md:8,15,93,94,109`.
- «a new law of the particles goes into both» (`stepFlat`, `stepSpace`).
- «a change to that law in `field_step.ts` goes into `dragRate`».
- «…goes into `lineRate` and `layFieldLine`».
- «as in the other loops (`sheetPull`, `wellPull`)»; гравитация поля — GLSL, звёзд — TypeScript в `orbiters.ts`.
- Практика: общий текст закона (как `BEHIND_GLSL`, `SHEET_GLSL`) плюс тест «частица и звезда на одной орбите».
- «прочитано в коде»

Точки синхронизации, которые держит только проза:
- 23 текстурных юнита (`CLAUDE.md:89`): литералы в пяти файлах (`particle_renderer.ts:56-74`, `field_feedback.ts:25-32,107-113`, `marks_program.ts:14`, `photon_program.ts`, `ray_image.ts`), уникальность не проверяется. Сейчас числа совпадают.
- Новое значение частицы: `FIELD_FLOATS`, `FIELD_VARYINGS`, смещения, `send`.
- Текстура шага отправляется до шага.
- Новая программа — в `startRendererPrograms` или `prepare`.
- То, что рендерер несёт между кадрами, — в `save`.
- Ключи в `CALM_REFUSED_KEYS`, `CALM_LIGHT_KEYS`, `TITLE_DRAWN_KEYS`, `PREPARED_KEYS`.
- Строка в `parseSettings` и `readTracks`.
- `drawnAtHole` (`docs/scene.md:60`); камера диска и линзы (`:138`).
- `SCENE_LABEL` вместе с `public/index.md`; строка в `docs/frame_cost.md`.
- Список `filmless` дважды: `mcp/describe_text.mjs:12` и `audit.mjs:249`.
- Хук есть ровно один (`.claude/hooks/earlier_films.mjs`) — это образец, как прозу сделать исполнимой.

**5. Одна вещь под разными именами на каждом слое**
- `src/lib/scene.ts:1339,1401,1415,1552,1567,1813`, `src/lib/field_step.ts:50-64`.
- Прямых копий store→step 56, переименовано 39; store→composite 152, переименовано 54.
- Цепочки: «Particles on Sheet» = `gridRide` = `u_ride.x`; «Inertia» = `gravityInertia` = `inertia` = `s_inertia`; «Lens Ray Image» = `threeDImage` = `rayImage`; «Twist» = `lensingRotation` = `swirl`; «Field Depth» = `farZ` = `holeDepth` и `gravityDepth`; «Orbital Force» = `orbitalStrength` = `orbitSense`.
- Коллизия: `orbitEscape` в store — настройка звёзд, в step — производная от `gravityReach`.
- Префиксы: 15 из 68 разнесены по нескольким категориям. У Supernova 16 префиксов и ни одного своего; `grid*` покрывает 99 ключей двух категорий; `star*` — и сверхновая, и фон; `orbit*` — звёзды, `fieldOrbit*` — вещество, `orbitalStrength` — закрутка.
- 50 меток делят несколько ключей («Size» — 11, «Brightness» — 8).
- Описания ссылаются на другие ручки по метке панели 552 раза, по ключу — 3. Меток «Gravity Redshift» (3 раза), «Lattice Unit», «Ring Receding» не существует.
- Практика: имена шага и униформ порождать из ключа; ссылки давать ключами; аудит проверяет описания и гиды, а не только `knobs.md`.
- «прочитано в коде»

**6. Единицы: одно обозначение на разные величины, разные обозначения на одну**
- `src/lib/simulation_specs.ts:50-67`, `CLAUDE.md:110`.
- Длины в радиусах дыры — 65 слайдеров в четырёх записях: «×» 36, « r» 26, «%» 2, без единицы 1.
- «×» значит и радиусы (42), и кратность закону.
- В радиусах Шварцшильда — `orbitClosest`, `orbitEscape`, `orbitTidal` (« rs»), `planetSurface` и `horizonScale` («×»), при правиле «всё в радиусах дыры».
- Диапазон 0..1 у 140 слайдеров: «%» 106, без единицы 29, «×» 2, on/off 3 (`gravityInertia` «0.00» рядом с `gravityRelativity` «100%»).
- Без единицы 148 слайдеров при правиле «every value carries its unit».
- Прочее: px — 48; «scene units» — 2 (`farZ`, `spawnRadius`); за кадр 60 Гц — 8 против секунд; «/s» и « /s»; углы в градусах — 35, `ringSide` хранится в радианах и показывается в градусах, ещё 2 «rad» и 2 «rad/s».
- «Включено» кодируется тремя способами: 8 булевых, 3 слайдера 0/1, остальное «> 0». Фон — три канала 0–255 при 42 цветах `#rrggbb`.
- Практика: перечисление `unit` в спеке, одна запись на единицу.
- «прочитано в коде»

**7. Новая настройка пишется примерно в 12 местах, а `CLAUDE.md:108` говорит «described once»**
- Места: поле `ParticleState`; умолчание в `particle_store.ts`; `SIMULATION_SETTING_KEYS`; спека; описание; строка `settings_body.tsx`; упоминание в `knobs.md`; строка в `advance`; поле `StepSettings`; `STEP_KEYS`; `createStepSettings`; `s_<name>` в шейдере. Для композита — униформа, `setUniform`, объявление.
- Компилятор держит: описание (`Record<SimulationSliderKey, string>`), ключ из store, тип `field` строки панели, `STEP_KEYS`.
- Аудит держит (`audit.mjs:104-293,916-949`): спека есть в списке ключей, есть строка панели, подсказка ≤ 42, умолчание на сетке, имя есть в `knobs.md`, «кто-то читает».
- Не держит никто: единицу, согласие hint и description, умолчание против «реального», ссылки по меткам, рецепты.
- Проверка «кто-то читает» — совпадение слова где угодно в `src`.
- Аудит не входит в `pnpm lint` и обязателен только при добавлении, переименовании, удалении (`CLAUDE.md:26`); смена умолчания, диапазона или закона его не требует.
- Дрейфа «ключ без описания», «спека без строки», «подсказка > 42», «имя в `knobs.md` не существует» не найдено.
- Практика: одно объявление, из него тип store, список ключей, строки панели, имена шага.
- «прочитано в коде»

**8. «Each fact has one home» (`CLAUDE.md:107`) не выполняется**
- Смыслы: 8 переключателей описаны в `src/lib/agent_values.ts:24-33`, 3 «прочих» — в `scene_api.ts:106-110`.
- Таблица расстояний камеры (1.32 / 2.13 / 2.86 / 8 / 30) стоит и в `agent_values.ts:30`, и в `setting_descriptions.ts:211`.
- Умолчания: 67 строк `knobs.md`, `SKILL.md:78-79` (40° и 20°), строка `film.ts:1832` («0.3 unless set»). 15 сверенных совпали, числа никто не проверяет.
- Гейты: `on` категорий (24), `Gate:` в `knobs.md` (38), заметки планировщика (3).
- Рецепт кольца дословно в `SKILL.md:69-73` и `film.ts:2310`.
- Разошлось: `film.ts:2309` (п. 2); `SKILL.md:179` «step 6 above», а обзор — шаг 7 (`:137`); `SKILL.md:172` (п. 1); несуществующие метки (п. 5).
- «прочитано в коде»

**9. Пресеты: физически реального базового нет**
- `src/store/preset_store.ts:27-45`, `knobs.md:86-92`.
- Schwarzschild («A real non-rotating black hole: no tuning») отличается от Default 7 ключами. Четыре из них (`lensingRotation`, `lensingCore`, `lensingMaxBend`, `lensingReach`) — стилизованная линза, которая под трассировкой по умолчанию не действует.
- Он оставляет `gravityInertia` 0, `gravityReach` 5, `ringSpinFollow` 0.
- «Поле на значениях природы» есть только прозой в `knobs.md`.
- Значения пресетов аудит со спеками не сверяет; я сверил — все на сетке.
- Якорь «N = real» стоит в 19 подсказках тремя словами (real 15, nature 3, Newton 1), а в описаниях таких ручек не меньше 32; у `gravityInertia` подсказка — «0 = none».
- Практика: поле `real` в спеке и порождаемый пресет Nature, который проверяет аудит.
- «прочитано в коде»

**10. Структура: границы идут по конвейеру, файлы не помещаются в контекст по частям**
- `src/lib/scene.ts:938-2757`, `src/lib/webgl_shaders.ts`, `src/lib/field_step.ts:120,373-390`.
- `advance` — одна функция на 1820 строк и 596 чтений `state.`.
- Пять файлов по 2400–3350 строк (36–55 тыс. токенов каждый); в `docs/scene.md` 12 строк длиннее 1000 символов (до 3805).
- Композит: 340 униформ, 336 вызовов `setUniform`, у 106 `vec4` компоненты названы только комментарием (как и `u_shape[8]`, `u_ride`).
- Шаг уже порождает `#define s_<name>` из одного списка — образец для остального.
- По законам выделены `orbiters.ts`, `companion.ts`, `kerr_trace.ts`, `light_front.ts`; поле и композит держат десятки законов в одном тексте.
- Практика: блок закона — модуль (его чтение настроек, GLSL, упаковка униформ с именами полей), таблица юнитов одним перечислением.
- «прочитано в коде»; оценка влияния на контекст — «вывод».

**11. Ответы API не разбираются машиной**
- `src/lib/agent_values.ts:58-66,167-168`, `mcp/space_mcp.mjs:61,657`.
- Хорошее: неизвестный ключ называет ближайшие; `set` возвращает `clamped`.
- Но `clamped` не отличает выход из диапазона от округления к шагу.
- Заметки фильма приходят одной строкой «Adjusted: a; b» — клампы, бездействующие ручки и читаемость титров вместе, без кодов.
- Формат фильма — `additionalProperties: true` плюс проза: `FILM_GUIDE` 38 тыс. символов, с гидами скрипта и рила около 14 тыс. токенов.
- Карта «эффект → ручки» — `knobs.md`, 190 КБ прозы (около 50 тыс. токенов).
- Практика: заметки как `{ code, key, severity }`, JSON Schema фильма, карта эффектов данными.
- «прочитано в коде»

## Ручки, чьё умолчание не равно физически реальному

| Ключ (метка) | Умолчание | Реальное | Откуда реальное |
|---|---|---|---|
| `gravityInertia` (Inertia) | 0 | 1, первый закон Ньютона | описание |
| `gravityReach` (Gravity Reach) | 5 радиусов | без края; 200 (верх) ближе всего | описание |
| `orbitalStrength` (Orbital Force) | 40 | 0, заменитель («no real value») | описание, `knobs.md:73` |
| `lensingAbsorption` (Light Absorption) | 0.25 | 0 | описание |
| `ringSpinFollow` (Ring Follow Spin) | 0 | 1 | только `knobs.md:78` |
| `ringDoppler` (Doppler Contrast) | 0.2 | из наклона спина: 1 с ребра у ISCO, 0.29 при 17° | описание |
| `ringFeed`, `ringFeedEnabled` (Infall Strength) | 0.9, включено | нет: заменитель | описание |
| `fieldOrbitHeat` (Orbit Heat) | 0 | 100% | подсказка |
| `flowTraceHeat` (Disc Heat) | 0 | 100% | подсказка |
| `flowGravity` (Flow Gravity Pace) | 0 | 100%, темп Кеплера из притяжения | описание |
| `companionInspiral` (Pair Inspiral) | 0 | 1 | подсказка |
| `companionWaves` (Gravitational Wave Strength) | 4.3 | 1 | подсказка |
| `fieldLinePace` (Field Line Pace) | 0.02 | 1 | подсказка |
| `neutronTurn` (Neutron Star Turn) | 0.05 /с | сотни в секунду; верх слайдера 2 | описание |
| `plasmaMottle` (Plasma Mottling) | 35% | 10⁻⁵ | описание |
| `gridDepth`, `gridSkyPull` | 2.5; 0 | нет: размер диаграммы | описание |

На реальном значении по умолчанию стоят: `gravityStrength` 1, `gravityFalloff` 2, `gravityRelativity` 1, `gravityFarClock` 1, `frameDrag` 1, `frameDragFalloff` 0, `frameDragSight` 1, `horizonScale` 1, `gravityRedshift` 1, `particleDoppler` 1, `particleBeam` 3, `flowTraceDoppler` 1, `flowTraceBeam` 4, `threeDImage` 1, `companionPrecession` 1, `companionSpin` 1, `orbitDrag` 1, `gridWellWidth` 1, `gridFrontStrength` 1, `lightPathStrength` 1, `dragRingPace` 1, Turn Falloff потоков 1.5, `lensingTraced` и `threeD` включены.
