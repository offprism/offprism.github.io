# offprism.github.io

Website of [OffPrism](https://github.com/offprism/launcher) — https://offprism.github.io

[Join OffPrism on Discord](https://discord.gg/afFCUJRgzP)

Run `bash src/make.sh` to build the English site from `src/pages/en/`, `src/head.en.html` and `src/foot.en.html`. Existing legacy URLs under `/ru/` redirect to their English equivalents.

- The first two lines of every page are `<!-- title: ... -->` and `<!-- nav: ... -->`.
- `feed/feed.xml` is the Atom feed shown in the launcher's news bar — add an `<entry>` for every news post.
- Download links, file sizes and the version label are filled from the latest GitHub release by `assets/site.js`.
