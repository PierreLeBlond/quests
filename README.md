# quests

A minimalist todo app as a list of quest, composed by steps.

## development

### prisma

Add into `.env.local` your development `DATABASE_URL` environment variable pointing to a `psql` database.

`DATABASE_URL=postgres://<user>:<password>@localhost:5432/quests`

#### on init or shema changes

`pnpm prisma contract emit`
`pnpm prisma migration plan --name <change>`
`pnpm prisma db migrate`

### github oauth

Add into `.env.local` your development `GITHUB_CLIENT_ID` and `GITHUB_CLIENT_SECRET`.
See https://docs.github.com/en/apps/oauth-apps/building-oauth-apps/creating-an-oauth-app

`GITHUB_CLIENT_ID="<github client id>"`
`GITHUB_CLIENT_SECRET="<github client password>"`

## deployment

You'll need to provide several environment variables :

- DATABASE_URL : `psql` database url
- GITHUB_CLIENT_ID
- GITHUB_CLIENT_SECRET
- NEXT_PUBLIC_BASE_PATH

And some github secrets :

- FTP_SERVER
- FTP_USERNAME
- FTP_PASSWORD

### db migration

The standalone npm script should copy along the prisma folder.
Then, on the server,
`npm i --legacy-peer-deps`
`npx prisma db migrate`
should update the production db.

`pnpm prisma migration ref set production <newest_migration_name>`

commit & push to remote.

### test deploymemt

You can test deployment with [act](https://github.com/SamKirkland/FTP-Deploy-Action/tree/v4.3.5/)

```
act push push --secret-file .env
```

Prior that you provided ftp github secrets in your .env too !
No files should be copied as it should run in dry mode.
