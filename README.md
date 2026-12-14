# Open Source Arras

<img alt="Logo" src="public/favicon/512x512.png" width="100"/>

![GitHub Release](https://img.shields.io/github/v/release/open-source-arras/open-source-arras)
![Discord](https://img.shields.io/discord/1004907608018264094)
![GitHub repo size](https://img.shields.io/github/repo-size/open-source-arras/open-source-arras)

> [!WARNING]
> **Open Source Arras is beta software.** This build is **not** representative of the final product. Expect bugs and missing features.
> 
> Major updates may introduce breaking changes that alter how important things work. It is *your responsibility* to keep your server up-to-date and functioning properly!

## Setup Guide (Localhost)
Install Node.js from either [the Node website](https://nodejs.org) or your distribution's package manager (for \*nix-like systems). Once Node.js is installed, [download the source code of the latest release](https://github.com/open-source-arras/open-source-arras/releases) and extract it.

Open the extracted folder in a terminal window, then run this command to install dependencies:
```sh
~$ npm install
```

Then, run this command to actually start the server:
```sh
~$ npm run start
```

If there aren't any errors, your server will start up. Go to `localhost:8080` in your favourite web browser (keep the terminal window open, closing it will shut down the server) to play.

> [!NOTE]
> If you're having issues launching from `run.sh`, make sure the file is set to be able to run as an executable in its properties. This only needs to be done once.

### Eslint
It's a CLI which looks for code patterns that are disallowed in the `eslint.config.mjs` file.
If you choose to [install eslint](https://eslint.org/docs/latest/use/getting-started#global-install), you can just do `eslint --fix` in the root folder to check if your code follows the rules.
If you want the codebase to follow different (or more) rules, edit the eslint config file.
If you do not care about any of this, just ignore that eslint exists or the errors or warnings that it puts out.

## External Links
- [Stoat](https://stt.gg/S4tqfeAK)
- [Discord](https://discord.gg/arras)
- [YouTube](https://www.youtube.com/@OpenSourceArras)

*p.s. if something goes terribly wrong it's not our fault*
