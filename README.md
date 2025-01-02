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
