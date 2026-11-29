# Working in this repository

Some subdirectories have their own `CLAUDE.md` with rules specific to that project (for
example `Stoolball.Data.SqlServer.IntegrationTests/CLAUDE.md`, which requires running the
affected tests locally after any change there, before reporting the work as done — a
successful build is not enough).

The default branch is `main`, not `master`. Base new branches and pull requests on `main`,
whatever the git status snapshot at the start of a session says.

Never touch the `.UmbracoCloud` folder in the repository root. Don't edit, add, delete or
move anything in it, even when it holds a copy of code you are changing elsewhere.

When running the site locally, always run it in the `Development` environment by setting
`ASPNETCORE_ENVIRONMENT=Development`, and check that the output shows
`Hosting environment: Development`. `dotnet run --environment Development` is not enough. See
`docs/GettingStarted.md`.

It's always safe to stop and restart the site during development. If a running `Stoolball.Web`
process locks DLLs and blocks a build or test run, stop it without asking. When you've finished
your work, always restart it (in the `Development` environment, as above).

## Running the SQL Server integration tests

Any change to `Stoolball.Data.SqlServer`, `Stoolball.Data.SqlServer.IntegrationTests`,
`Stoolball.Testing`, or SQL/repository code elsewhere should be checked by running the
integration tests (see `Stoolball.Data.SqlServer.IntegrationTests/CLAUDE.md`).

The tests need a SQL Server instance. Locally the fixture finds one itself. When
`GITHUB_ACTIONS=true` (including a Claude session running in GitHub Actions) the fixture
instead expects a Docker container named `integration-tests-sql` and the `SQL_SERVER_USERNAME`
and `SQL_SERVER_PASSWORD` environment variables, which PR checks (`run-tests.yml`) set up but
the Claude workflow does not. Docker is available on the Claude runner, so start it yourself.
**Don't report that the tests can't be run just because the container or variables are
missing:**

```bash
export SQL_SERVER_USERNAME=sa
export SQL_SERVER_PASSWORD='Tmp-Passw0rd-'$RANDOM   # throwaway; meets SQL Server complexity rules
docker run --name integration-tests-sql -e ACCEPT_EULA=Y -e "SA_PASSWORD=$SQL_SERVER_PASSWORD" \
  -p 1433:1433 -d mcr.microsoft.com/mssql/server:2022-latest
sleep 20   # let SQL Server start
dotnet test ./Stoolball.Data.SqlServer.IntegrationTests/Stoolball.Data.SqlServer.IntegrationTests.csproj \
  --filter "FullyQualifiedName~SqlServerClubRepositoryTests"   # narrow the filter to the affected tests
```

Remove the container afterwards with `docker rm -f integration-tests-sql`. Never commit the
password.

## Compiling SCSS

The `.css` files in `Stoolball.Web/wwwroot/css` are compiled from the `.scss` files there and
ignored by git. Never edit them directly.

After changing an `.scss` file, or switching to a branch that changes one, run
`npm run build:css` from the repository root before testing. `dotnet build` also does this,
but a site that is already running keeps serving the old CSS until it is compiled. If the
build reports that `sass` is missing, run `npm install`.

## Build warnings

When you write new code, resolve any build warnings it introduces (for example nullable
reference warnings in new tests) rather than leaving them for later. Don't spend time fixing
warnings in code you haven't touched.

## Playwright tests for pages

The end-to-end tests in `Playwright/` cover every page on the site. See `Playwright/CLAUDE.md`
for how to write and run them.

- **New pages:** every new page needs a spec in `Playwright/tests/` with at least the basic
  tests: `Validates` (`expectValidHtml`), `Passes AXE` (`expectNoAccessibilityViolations`)
  and, if the page requires authentication, `Requires authentication` (checks for the sign-in
  form when signed out). A page is a new controller and view, a new route in
  `StoolballRouteParser.cs` that renders a different view, or a new Umbraco template. A new
  URL that reuses an existing view and already has a spec doesn't need another one.
- **Changes to a page's UI:** a change to the markup, behaviour or content of a page (views,
  partials, view models, controllers, CSS or JavaScript) should come with a test that covers
  the change, added to that page's spec. Extend the existing spec rather than adding a new
  file.
- **Run the tests:** after any change that affects a page's UI, run the Playwright specs for
  the affected pages against the site running locally, before reporting the work as done. A
  change to a shared partial, layout, CSS or JavaScript file affects every page that uses it,
  so run those specs too, or the whole suite if it is used widely. A successful build or
  typecheck is not enough. If the site isn't running and can't be started, say so explicitly
  rather than reporting success.

Before editing files in a directory for the first time in a session, check for a
`CLAUDE.md` in that directory and in each parent directory up to the repository root
(for example, editing a file in `Stoolball.Testing/Factories/` means checking both
`Stoolball.Testing/Factories/` and `Stoolball.Testing/`), and follow them. Its instructions are not always surfaced
automatically just because this root file has been read.
