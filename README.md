# thereisnoriver.github.io

Personal site of Kangeun Noh, built with [al-folio](https://github.com/alshedivat/al-folio) (Jekyll).

## Where to edit

| What | File |
| --- | --- |
| First line, introduction, research interests | `_pages/about.md` |
| Posts | `_posts/YYYY-MM-DD-name.md` (published at `/posts/name/`) |
| Projects | `_projects/*.md` |
| CV | `_data/cv.yml` |
| Email and social links | `_data/socials.yml` |
| Colors and spacing | `_sass/_custom.scss` |
| Sky on the front page (night, dark mode only) | `assets/js/sky.js` |
| Dark or light by default | `assets/js/theme.js` |
| Site title, description, tags on the blog page | `_config.yml` |

Add `selected: 4` to a post to list it under "selected writing" on the front page. The number sets the order.

## Run locally

Ruby 3.3 is required.

    bundle install
    bundle exec jekyll serve

## Deploy

Pull requests to `main` are built as a check. Pushing to `main` publishes the site with GitHub Actions.
