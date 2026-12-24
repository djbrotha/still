# Still

A calm focus timer with a small task list. No account, no server, no noise.

![Still focus timer and task list](docs/preview.svg)

## Live site

Open the live app: <https://djbrotha.github.io/still/>

GitHub Pages hosts the site from the `main` branch.

## What it does

- **Three timer modes.** Focus (25 min), short rest (5 min), and long rest (15 min).
- **Simple controls.** Start, pause, and reset. Press `Space` to start or pause when you are not typing.
- **Daily focus count.** Each finished focus block adds one to the count for today.
- **Task list.** Add short tasks, mark them done, delete them, or clear finished tasks.
- **Stays on your device.** Tasks and the daily count are saved in your browser with `localStorage`.
- **Fits phones and computers.** The layout changes for small screens.
- **No dependencies or build step.** Plain HTML, CSS, and JavaScript.

## Try it locally

Open `index.html` in your browser. That is enough.

If you want a local web server, run this command in the project folder:

```bash
python3 -m http.server 8000
```

Then open <http://localhost:8000> in your browser.

## Host your own copy

You need a free GitHub account. Sign up at <https://github.com/signup>.

### Step 1: Make a repository

1. Go to <https://github.com/new>.
2. Type a repository name, for example `still`.
3. Select **Public**. GitHub Pages is free for public repositories.
4. Do **not** tick "Add a README file", "Add .gitignore", or "Choose a license". This project already has them.
5. Click **Create repository**.

### Step 2: Upload the files with your browser

1. On the new repository page, click **uploading an existing file**.
2. Open the project folder on your computer.
3. Select these items and drag them into the browser window:
   - `index.html`
   - `styles.css`
   - `app.js`
   - `assets` (folder with the icon)
   - `docs` (folder with the README preview image)
   - `README.md`
   - `LICENSE`
4. Wait until the file list stops loading.
5. In the **Commit changes** box, type `Add Still focus timer`.
6. Click **Commit changes**.

The hidden `.gitignore` file is optional for the browser upload. Skip it if your file browser does not show hidden files.

### Step 3: Turn on GitHub Pages

1. In the repository, click **Settings**.
2. In the left sidebar, click **Pages**.
3. Under **Build and deployment**, open **Source** and select **Deploy from a branch**.
4. Under **Branch**, select `main` and folder `/ (root)`.
5. Click **Save**.
6. Wait 1 to 2 minutes. Reload the **Pages** settings page.
7. GitHub shows your site link at the top, like `https://YOUR-USERNAME.github.io/still/`.
8. Click **Visit site**.

### Upload with Git instead (optional)

Use this way if Git is installed and you prefer the terminal. Run these commands in the project folder. Replace `YOUR-USERNAME` with your GitHub user name.

```bash
git init
git add .
git commit -m "Add Still focus timer"
git branch -M main
git remote add origin https://github.com/YOUR-USERNAME/still.git
git push -u origin main
```

Then do Step 3 to turn on GitHub Pages.

### Change the site later

1. Edit the files on your computer.
2. On GitHub, open your repository.
3. Click **Add file** → **Upload files**.
4. Drag in the changed files and click **Commit changes**.
5. Wait 1 to 2 minutes for the site to update.

## Privacy

Still has no backend and sends no data to a server. Your tasks and daily focus count are kept in your browser under the `localStorage` key `still.v1`. The page loads fonts from Google Fonts. The **Clear all data** button removes everything Still saved in your browser. Click it twice to confirm.

## Project files

```text
.
├── index.html          Page structure
├── styles.css          Colors, layout, and motion
├── app.js              Timer, tasks, and save logic
├── assets/
│   └── favicon.svg     Leaf logo
├── docs/
│   └── preview.svg     Preview image for this README
├── LICENSE             MIT license
└── README.md           This guide
```

## License

MIT. See [LICENSE](LICENSE).
