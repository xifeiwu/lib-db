## Intro

This module contains commonly logic for db opration, and some useful Models and common operations for these Models.
It depends on lib js, node and types/common.
The host project's dependencies should also include dependencies of this project.

## Structure

Besides dir service, test, utils, other dirs a cluster of Models and operations based on these Models, this project served as utils for other projects that have db operation.

## Sqlite vs Mysql

SQLite does not support 'INTEGER' with UNSIGNED or ZEROFILL. Plain 'INTEGER' will be used instead.
SQLite does not support size parameter, like `varchar(6)`, `boolean(2)`
SQLite will treate SMALLINT, MEDIUMINT, INTEGER as INTEGER.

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