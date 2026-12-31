# Cantastorie: La pagina perduta

*Storyteller: The Lost Page*

![Title screen](docs/screenshots/title.png)

A short 2D pixel art RPG for the browser, somewhere between Pokémon and D&D: top-down exploration and tall grass on one side, d20 rolls and a party of four on the other. Holding it together is a storyteller who keeps getting interrupted by his audience.

**[Play it here](https://cantastorie-la-pagina-perduta.netlify.app/)**, on desktop or phone. The game is in Italian.

## The game

A green dragon has settled in the tower above the village of Rovoscuro and taken its book, where whatever is written comes true. The last page is missing, so the story can't end and nobody can leave. Four heroes are stuck inside it, and the only way home is to finish the tale.

You pick one hero, free the other three, collect three seals, recover the lost page and face the dragon. You can fight him, bargain with him or trick him.

![The storyteller and four kids at the tavern](docs/screenshots/tavern.png)

![The party walking through the village](docs/screenshots/exploration.gif)

![A group battle](docs/screenshots/battle.gif)

## How it was made

This is a hobby project, not a serious production. I had an idea for a game, starting from the characters of my tabletop group, and wanted to see how far I could take it with Claude.

- **[Claude](https://claude.com/claude-code)** wrote the game: code, tests, music, sound effects and most of the map art, plus much of the text. I brought the idea, made the choices and playtested.
- **Nano Banana 3** generated some of the images, such as the tavern and the endings, and the character sprites used in battle.
- **[Phaser](https://phaser.io/)**, **TypeScript** and **Vite** run it.

Music and sound effects are synthesized in the browser: there are no audio files.

## Run it locally

You need [Node.js](https://nodejs.org/).

```
npm install
npm run dev
```

`npm test` runs the tests, `npm run build` creates the static site in `dist/`.

## Controls

| Key | Action |
|---|---|
| Arrows or WASD | Move |
| Z or Enter | Interact, confirm |
| X or Shift | Run |
| Esc | Party menu, back |
| M | Mute |

On a phone, the controls appear on screen.

## More details

The design notes are in [`docs/`](docs/), in Italian. **They spoil the whole story, endings included.** For the code, start from [09-tecnica](docs/09-tecnica.md).

## License

The code is released under the [MIT License](LICENSE). Story, dialogue, characters and images are not covered by it, even where they sit inside the source files: please ask before reusing them.
