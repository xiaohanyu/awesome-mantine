# The site

A static page generated from the list in [`../README.md`](../README.md). To add, change or remove an
entry, edit the README: nothing here has to be touched.

## How it works

1. `npm run catalog` reads the README and its git history, then looks up stars and last commit on
   GitHub, version, weekly downloads and supported Mantine versions on npm, and each project's own
   social image. It writes `data/catalog.json` and `public/previews/`, both ignored by git.
2. `npm run build` exports the page to `out/`.
3. The `Site` workflow does both on every push to `main` that touches the README or this folder, and
   once a day for fresh numbers. If GitHub or npm does not answer, the published site stays as it is. A project
   deleted from either only loses its own numbers.

On a pull request the workflow only builds, and fails when a bullet of the list cannot be read as
`- [Name](https://url) - Description.` (another dash, a colon or an indent is fine). On `main` such a bullet is left out with a warning, and the rest
of the page is published. `npm run check-readme` runs the same check by hand.

An entry under a new `##` or `###` heading shows up on its own. `data/hints.json` says where to find
the repository or the npm package when an entry's link does not lead there; it is optional.

## Run it

```sh
cd site
npm install
npm run catalog   # needs `gh auth login` or GITHUB_TOKEN
npm run dev
```

## Turn it on

Repository **Settings > Pages > Build and deployment > Source: GitHub Actions**, then run the `Site`
workflow once from the **Actions** tab.

GitHub pauses scheduled workflows after 60 days without activity in the repository. If the numbers get
old, enable the workflow again from the **Actions** tab.
