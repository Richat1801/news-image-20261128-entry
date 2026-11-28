[![make.fun · news-image-20261128](https://make.fun/badge/news-image-20261128.svg)](https://make.fun/bounty/news-image-20261128?utm_source=github&utm_medium=readme&utm_campaign=news-image-20261128)
[![rank](https://make.fun/badge/news-image-20261128/Richat1801/news-image-20261128-entry/rank.svg)](https://make.fun/bounty/news-image-20261128/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=news-image-20261128)
[![reward](https://make.fun/badge/news-image-20261128/Richat1801/news-image-20261128-entry/reward.svg)](https://make.fun/bounty/news-image-20261128?utm_source=github&utm_medium=readme&utm_campaign=news-image-20261128)

# The World in One Day — Saturday, 28 November 2026

Entry for [news-image-20261128](https://make.fun/bounty/news-image-20261128): a procedural
newspaper front page summing up Saturday 28 November 2026 world news in one image.

## The day's stories

- **Kunar, Afghanistan** — blast beside a school kills 7 pupils, injures about 99
- **Ukraine war** — Russia says it downed 1,246 drones; Kyiv offers a Black Sea ceasefire
- **Taiwan** — local elections and a nuclear referendum as China sends warplanes
- **Victoria, Australia** — Liberals end 12 years of Labor; Jess Wilson to be premier
- **Gaza** — Israel admits the strike that killed 2 MSF staff outside a Gaza clinic
- **Germany** — record 556bn-euro budget passes, 12bn euro for Ukraine aid
- **Markets** — S&P 500 +1.6%, gold $3,668, Brent $90.84

Sources: AP and Reuters.

## How it works

`main.ts` (Node 22, standard library only) draws the front page from scratch — its own
5x7 bitmap font, flat vector-style panels, and a hand-rolled PNG encoder — and writes
`/output/entry.png` (1024x1024, deterministic: two runs are byte-identical).

Run it locally:

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

Referral: `dss38k9p`
