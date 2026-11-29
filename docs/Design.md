# Design

[Bootstrap](https://getbootstrap.com/) is used as the basis for the CSS, primarily for its familiarity for anyone coming to the project. The SASS version of Bootstrap is used to avoid including too much unused CSS.

The SCSS files in `Stoolball.Web/wwwroot/css` are compiled to CSS when the project is built, if any of them have changed. The compiled files are not committed. To see changes without building the project, compile the SCSS files from the root of the repository:

```pwsh
npm run build:css   # or 'npm run watch:css' to compile again on every change
```

Icons are from [Material UI](https://material.io/resources/icons) and [iconmonstr](https://iconmonstr.com).
