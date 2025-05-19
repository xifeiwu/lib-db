## Intro

This module contains commonly used functionality of db, it may used as submodule of ths host project.
It depends on lib fe and node.

## Structure

├── README.md
├── index.ts
├── models                  Commonly used Models
├── operation               Common Operation for Models
├── package.json
├── service                 Common logic used for db operation, models, operation of models or test
├── test                    Test againest Model Design or Model Operation Api
└── tsconfig.json

## Notice

1. Depends on lib/node
1. The host project should set dependencies of this project in it's dependencies

## Sqlite vs Mysql

SQLite does not support 'INTEGER' with UNSIGNED or ZEROFILL. Plain 'INTEGER' will be used instead.
SQLite does not support size parameter, like `varchar(6)`, `boolean(2)`
SQLite will treate SMALLINT, MEDIUMINT, INTEGER as INTEGER.

## Summary


## Structure

1. Related models are defined in models dir.
2. Commonlly used Model operations are implemented in functions of files list in operation dir, some more small granularity functions used cross multiple files(or test files) are located in service dir.
3. data dir is used to locate logic that generate data for tables

asset
├── data
│   ├── asset.model.ts
│   └── index.ts
├── index.ts
├── models
│   ├── asset.model.ts
│   └── index.ts
├── service
│   ├── asset.model.ts
│   └── index.ts
└── operation
    ├── asset.test.ts
    ├── init.ts
    └── service.ts

**Thinking** : As Commonly used logic are already wrapped in operation layer, caller should rarely call Model directly?