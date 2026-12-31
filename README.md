<div align="center">

# nighty.sex

OLED black media viewer with Discord Components V2 gallery embeds.

[Open Site](https://nighty.sex) · [Browse Assets](https://github.com/aboveproof/nighty.sex/tree/main/asset)

</div>

---

## Features

- **OLED Preview Modal**: Centered `#000000` preview card displaying filename, MIME type, pixel dimensions, file size, copy link, raw open, and direct download controls.
- **All-Images Filmstrip & Grid**: Switch between all images from the bottom thumbnail strip, toggle the all-images grid (`G`), or click any image for fullscreen zoom (`Z`).
- **Keyboard & Touch Navigation**: Supports `←` / `→`, number keys `1`-`8`, `G` (grid), `Esc`, mobile swipe, and URL hash links (`/#tokyo.jpg`).
- **Discord Components V2 Embed**: Ships a `discord:component-embed` JSON block (`type: 17` Container + `type: 12` MediaGallery) listing every file in `asset/`, plus Open Graph and Twitter card fallbacks.

## Files

| File | Purpose |
| :--- | :--- |
| `index.html` | Viewer markup, Discord Components V2 JSON embed, and Open Graph tags |
| `style.css` | Pure `#000000` OLED layout, preview card, grid view, and zoom lightbox |
| `app.js` | Gallery state, metadata readout, keyboard/touch controls, copy/download actions |
| `asset/` | Hosted images (`cafe.png`, `proposal.jpg`, `wedding.jpg`, `paris.jpg`, `tokyo.jpg`, `rome.jpg`, `alps.jpg`, `mexico.jpg`) |
| `vercel.json` | Static Vercel config and `/asset` rewrites |

## Run Locally

```bash
git clone https://github.com/aboveproof/nighty.sex.git
cd nighty.sex
python -m http.server 8000
```

Open `http://localhost:8000`.

## License

GNU General Public License v3.0 (GPL-3.0). See [LICENSE](LICENSE).
