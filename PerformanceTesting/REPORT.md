# Отчёт о тестировании производительности

Оформите отчет REPORT.md (1-2 страницы, без «воды») со следующими разделами:

2. Профиль нагрузки: таблица эндпоинтов, их доля в профиле и список параметризованных
   полей.
3. Сводная таблица Capacity-теста по ступеням: Ступень (Target RPS/VU) | Actual RPS | med |
   p95 | p99 | Errors & | Container CPU % / RAM + вывод: какой максимальный RPS
   держит система в рамках SLO?
4. Диагноз узкого места (RED + USE): в какой ресурс уперлась система (CPU контейнера, RAM,
   конкуренция на запись в БД SQLite или ваш генератор k6)? Какой эндпоинт деградировал
   первым и почему?

## Стенд

ОС:

```shell
ProductName:		macOS
ProductVersion:		15.5
BuildVersion:		24F74
```

Процессор Apple M1, 8 ядер, 8 ГБ RAM.

Версия k6:

```shell
k6 v2.4.0 (commit/devel, go1.27.4, darwin/arm64)
```

Команда запуска приложения:

```shell
docker run --rm --name quickpizza -p 3333:3333 --cpus=0.5 --memory=512m ghcr.io/grafana/quickpizza-local:latest
```

## Профиль нагрузки

read (4/5 от нагрузки):

- GET /api/quotes (2/5)
- GET /api/ratings (2/5)

write (1/5 от нагрузки):

- POST /api/pizza (1/10): параметризованы `maxCaloriesPerSlice`, `mustBeVegetarian`, `minNumberOfToppings`,
  `maxNumberOfToppings`
- POST /api/ratings (1/10): параметризованы `pizza_id`, `stars`

Я сделал ступени длиннее (по 1 минуте, чтобы легче было отслеживать).

Перед запуском (read rate = 0):

```shell
CONTAINER ID   NAME         CPU %     MEM USAGE / LIMIT   MEM %     NET I/O           BLOCK I/O   PIDS
b14fd0c4718b   quickpizza   0.00%     22.12MiB / 512MiB   4.32%     16.4MB / 57.2MB   0B / 0B     6
```

Первая стадия (read rate = 12):

```shell
CONTAINER ID   NAME         CPU %     MEM USAGE / LIMIT   MEM %     NET I/O         BLOCK I/O   PIDS
689b45bf27ec   quickpizza   9.15%     15.87MiB / 512MiB   3.10%     105kB / 282kB   0B / 0B     5
```

Вторая стадия (read rate = 24):

```shell
CONTAINER ID   NAME         CPU %     MEM USAGE / LIMIT   MEM %     NET I/O           BLOCK I/O   PIDS
689b45bf27ec   quickpizza   17.86%    18.18MiB / 512MiB   3.55%     1.14MB / 4.89MB   0B / 0B     5
```

Третья стадия (read rate = 48):

```shell
CONTAINER ID   NAME         CPU %     MEM USAGE / LIMIT   MEM %     NET I/O           BLOCK I/O   PIDS
689b45bf27ec   quickpizza   26.97%    20.55MiB / 512MiB   4.01%     2.79MB / 12.7MB   0B / 0B     5
```

Четвёртая стадия (read rate = 96):

```shell
CONTAINER ID   NAME         CPU %     MEM USAGE / LIMIT   MEM %     NET I/O           BLOCK I/O   PIDS
689b45bf27ec   quickpizza   52.26%    23.65MiB / 512MiB   4.62%     4.95MB / 22.8MB   0B / 0B     
```
