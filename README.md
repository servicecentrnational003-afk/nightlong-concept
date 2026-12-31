# Nightlong

A dinner that lasts one night. Scrolling takes you from sunset to sunrise: the light, the dishes and the table change with the hour.

**Live site:** https://servicecentrnational003-afk.github.io/nightlong-concept/

Nightlong is a fictional restaurant, made as a design concept. The photographs are AI-generated. Nothing can really be booked.

## What is in it

- **The night.** Nine photographs joined in WebGL2. Each change starts at the horizon and runs down the table towards you.
- **The candle clock.** It burns down as you scroll. Its notches lead to the courses.
- **Booking.** One candle for every Saturday from April to October, as tall as that night is long. Sunset and sunrise times are calculated for 44°N 12°E.
- It works with reduced motion switched on, and without WebGL.

## Run it

Open `index.html`. No server is needed.

To rebuild `app.js` after changing `src/`:

```
npm install
npm run build
```

## Folders

- `src/`: the code
- `img/`: images used by the site
- `photo/`: the original photographs
- `v1-3d/`: the first version, made in real-time 3D

The typeface is Ysabeau, under the SIL Open Font License.
