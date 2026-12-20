# Sanskriti Stories

A small story app for children. It is plain files, with no build step and no server code.

## Put it online with GitHub Pages

1. Sign in at github.com and click **New repository**. Name it, for example, `sanskriti-stories`. Choose **Public** and click **Create repository**.
2. On the new repository page click **uploading an existing file**.
3. Unzip this folder. Drag everything inside it (`index.html`, `app.js`, `README.md`, the `data` folder and the `images` folder) into the upload area. `index.html` must sit at the top level of the repository.
4. Wait for the upload to finish, then click **Commit changes**.
5. Open **Settings**, then **Pages**. Under **Build and deployment**, set Source to **Deploy from a branch**, Branch to **main** and the folder to **/ (root)**, then click **Save**.
6. After a minute or two the page shows your address: `https://YOUR-USERNAME.github.io/sanskriti-stories/`. Share that link with anyone.

To update the site later, upload the changed files to the same repository and commit them.

## Files

- `index.html`: the page and its styles.
- `app.js`: the story shelf and the reader.
- `data/stories.js`: all story text and sources, one entry per story.
- `images/`: the pictures, one folder per story.

## Adding a story

Add an entry to `data/stories.js` (copy an existing one), put its pictures in a new folder under `images/`, and upload both. A part without a picture shows "Picture coming soon". Each story can list its `sources`, which appear on the last page.
