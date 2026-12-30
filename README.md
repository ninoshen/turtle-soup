# Turtle Soup 海龟汤

I love playing turtle soup with friends, so I made a web version where an AI plays the host.

You get a strange little story and ask yes/no questions until you figure out what really happened.

**[Play it here](https://turtle-soup-p8ch.onrender.com)** (the first load can take about 30 seconds)

![Asking the AI host questions](docs/gameplay.jpg)

There are 10 puzzles, and you can play in English or Chinese.

![Puzzle menu](docs/home.jpg)

## Run it yourself

```bash
npm start
```

Then open http://localhost:8000. It works without an API key, using simple keyword rules as the host. To use the AI host, see [.env.example](.env.example).

Made with plain JavaScript and Node.js.
