<div align="center">

# Semplicemente.io

**The portfolio of Semplicemente.io, privacy-first software built by a full stack developer.**

[Live site](https://semplicementeio.github.io/) · [Main website](https://semplicemente.io/) · [Blog](https://blog.semplicemente.io/) · [Support on Ko-fi](https://ko-fi.com/semplicementeio)

![HTML](https://img.shields.io/badge/HTML-E34F26?logo=html5&logoColor=white)
![CSS](https://img.shields.io/badge/CSS-1572B6?logo=css3&logoColor=white)
![JavaScript](https://img.shields.io/badge/JavaScript-F7DF1E?logo=javascript&logoColor=black)
![No dependencies](https://img.shields.io/badge/dependencies-none-success)
![License](https://img.shields.io/badge/license-AGPL--3.0-blue)

</div>

---

This is the place where my projects live on, whatever happens.

Everything I build is published on [semplicemente.io](https://semplicemente.io/). This repository keeps a copy of my portfolio on GitHub Pages, so that the list of what I have created stays online even if one day the main site no longer is. It updates itself once a day, and if the main site can't be reached it simply keeps the last version it published.

It is a minimal, clean version of the portfolio, with a simple design and nothing superfluous. No flashy animations, no decorative clutter, just who I am and what I have built.

## Features

- **Minimal design.** A simple, clean page that is quick to read and light to load.
- **Always in sync.** Once a day a GitHub Action reads the projects from the main site and rebuilds the page.
- **Fails safe.** If the main site is down or the project list looks broken, the last published list stays online.
- **Light and dark theme.** It follows the device and remembers the visitor's choice.
- **No tracking.** No cookies, no analytics, no external requests from the visitor's browser.
- **No dependencies.** Plain HTML, CSS and JavaScript, with no framework and no build step.

## How it works

The texts of the page are written directly in `index.html`. Only the project list comes from the main site, so that it never needs updating by hand.

```mermaid
flowchart LR
    A["semplicemente.io<br>project list"] -->|once a day| B["GitHub Action<br>scripts/build.mjs"]
    B --> C["_site/<br>finished page"]
    C --> D["GitHub Pages"]
```

1. The workflow [`deploy.yml`](.github/workflows/deploy.yml) runs every day at 05:17 UTC, and on every push to `main`.
2. It runs [`scripts/build.mjs`](scripts/build.mjs), which reads the project list from the main site (`index.html` and `translations.js`). The data is only parsed, never executed.
3. The script writes the project cards and the date of the last update into the page, and puts the result in the `_site/` folder, which is never committed.
4. The workflow publishes `_site/` to GitHub Pages.

If the main site can't be reached, or the list looks broken, the build reuses the projects of the last published version. If there is no previous version either, nothing is published and the site already online stays as it is. A list is considered broken when it has fewer than 5 projects or less than half of the previous ones.

To publish it, set **Settings → Pages → Source** to **GitHub Actions**, then run **Pubblica il sito** from the Actions tab once. GitHub pauses scheduled workflows after 60 days without activity in the repository. The workflow tries to keep itself enabled, and if it ever stops you can turn it back on from the Actions tab, while the site stays online in the meantime.

## License

The code and the design are released under the [GNU AGPL v3](LICENSE), with an additional attribution term described in [NOTICE](NOTICE).

You are free to study, reuse and modify this work, as long as every page that uses it keeps a **visible credit to Semplicemente.io with a link to [semplicemente.io](https://semplicemente.io/)**, and you don't present it as your own original work.

The personal content is not covered by the license. The texts about me, the project descriptions, the name and logo "Semplicemente.io" and the images are © Semplicemente.io, all rights reserved. If you reuse this project, replace them with your own.

## Author

Made by **[Semplicemente.io](https://semplicemente.io/)** · [GitHub](https://github.com/Semplicementeio)

If you find my work useful, you can [buy me a coffee on Ko-fi](https://ko-fi.com/semplicementeio).
