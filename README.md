# Pelckmans Portaal++

A small Chrome extension that lets you change the order of the pinned
Lesmethodes on [Pelckmans Portaal](https://www.pelckmansportaal.be/). Click
**Volgorde aanpassen** in **Gepinde lesmethodes**, then use the up and down
buttons on a method. The order is saved in Chrome on this device and does not
change data in your Pelckmans account.

Choose **Groot raster**, **Klein raster**, or **Lijst** in the extension popup
to change the home-screen layout. **Groot raster** keeps the portal's original
layout and is the default. Your selection is saved on this device and applies
to the pinned and active method grids.

The toolbar popup shows how many methods are in your saved order and lets you
reset it. After resetting, refresh the portal page to return to its default
order.

## Install for development

1. Open `chrome://extensions` in Chrome.
2. Turn on **Developer mode**.
3. Choose **Load unpacked** and select this project folder.
4. Open or refresh Pelckmans Portaal.

## Add your logo

Put your finished PNG logo files in the `icons` folder as `icon16.png`,
`icon48.png`, and `icon128.png`. Then add those paths under the `icons` field
in `manifest.json`. The extension currently has no icon files, so it loads
without that manifest field.
