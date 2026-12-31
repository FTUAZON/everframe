# EVERFRAME

A family photo and video slideshow for the TV. It is a plain website: nothing to install, no database, no accounts besides GitHub and Vercel.

## Add photos

1. Put photos and videos in **`assets/photos`**.
2. Start each name with a number. That is the order they play in:
   ```text
   1 Christmas at Lola's.jpg
   2 Beach day.mp4
   3 Graduation.png
   ```
3. Push to GitHub. Vercel publishes them, and a TV that is already showing the page picks them up within about five minutes.

To keep new photos at the end, give them the next numbers. The words after the number become the caption. Camera names such as `IMG_2041` show no caption.

**File types:** JPG, PNG, WEBP, GIF, MP4 and WEBM. iPhone HEIC photos must be saved as JPG first. MOV videos play only in some browsers, so save them as MP4 (H.264).

**File size:** GitHub refuses files over 100 MB, or over 25 MB when uploaded through its website. Keep videos short.

## Put it online (once)

1. Upload everything in this folder to a GitHub repository, with `index.html` at the top level.
2. In Vercel, choose **Add New > Project** and pick the repository.
3. Press **Deploy**. Leave all the settings as they are.
4. Open the address on the TV.

**Privacy:** a private GitHub repository hides the files there, but anyone who has the Vercel address can see the slideshow. It asks search engines not to list it. Only add photos you are comfortable with, and share the address with family only.

## How it finds the photos

A website cannot look inside its own folders, so `make-list.js` writes the list of files to `assets/photos.js`. Vercel runs it on every push.

## Preview on your own computer

On Windows, double-click **`PREVIEW.bat`**. It lists your photos and opens the slideshow. Run it again whenever you add or remove photos. Opening `index.html` directly shows the list from the last time it ran.

On Mac or Linux with Node.js, run `node make-list.js`, then open `index.html`.

## Controls

Move the mouse to show the controls. Keys: Space play/pause · ← → previous/next · ↑ ↓ volume · M mute · F fullscreen · R restart · X shuffle · Q list · S settings · Esc close.

Settings are remembered on each screen.

## If something is wrong

| Problem | What to do |
|---|---|
| "Your first memory goes here" on Vercel | Check the photos are in `assets/photos`, and that the deployment log says "photos and videos listed". |
| A photo or video is skipped | The file is damaged or that browser cannot play it. Save it as JPG or MP4. |
| No sound, or fullscreen does not start | Browsers need one click or key press first. |

Fonts: Jost and Hanken Grotesk (OFL).
