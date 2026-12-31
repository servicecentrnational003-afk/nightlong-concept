import fs from 'fs'; for (let i = 1; i < 10; i++) fs.writeFileSync(`img/${i}.js`, `PHOTO(${i - 1},"data:image/webp;base64,${fs.readFileSync(`photo/${i}.webp`).toString('base64')}")`);
