# CrackMe Lab

[![Live Demo](https://img.shields.io/badge/demo-live-2f343d)](https://ozancilingir.github.io/crackme-lab/) [![Levels](https://img.shields.io/badge/levels-20-2f343d)](#levels) [![License](https://img.shields.io/badge/license-MIT-2f343d)](LICENSE) [![Languages](https://img.shields.io/badge/languages-EN%2FTR-2f343d)](#features)

![CrackMe Lab main levels screen](docs/screenshot-main.png)

CrackMe Lab is a browser-based, 20-level reverse-engineering practice lab for learning static analysis with Ghidra. The interface works as a static site and supports English and Turkish, with English selected by default.

## Features

- Twenty progressively challenging Windows PE exercises
- Three-step hints, progress tracking, and personal notes stored in the browser
- SHA-256 answer checking without a backend
- Ghidra beginner guide and cheat sheet
- Direct per-level downloads and a ZIP containing all exercises
- Solution guides and C source become available in the panel after a level is solved (or explicitly revealed)

## Live demo

https://ozancilingir.github.io/crackme-lab/

## Levels

| Level | Challenge | Focus |
|---:|---|---|
| 1 | The Note on the Door | Strings and basic decompilation |
| 2 | The Puzzle | Runtime string construction |
| 3 | Shifting Letters | Substitution and loops |
| 4 | Invisible Ink | XOR transformation |
| 5 | Mini Keygen | Algorithm analysis |
| 6 | Unbreakable Vault | Binary patching |
| 7 | Honeypot | Stripped symbols and decoys |
| 8 | Watching Eye | Anti-debugging and transformations |
| 9 | Custom Alphabet | Custom Base64-like encoding |
| 10 | Bitwise Lab | Bit shifts and masks |
| 11 | Checksum Trial | Length, prefix, and checksum |
| 12 | Substitution Box | Lookup table substitution |
| 13 | Indirect Call | Function pointers |
| 14 | Rolling XOR | Changing XOR key |
| 15 | State Machine | Switch-driven state machine |
| 16 | Tiny Hash | Compact non-cryptographic hash |
| 17 | Opaque Paths | Opaque predicates and dead branches |
| 18 | Runtime Decode | Runtime string decoding |
| 19 | Mini VM | Bytecode interpretation |
| 20 | Final Protocol | Stripped anti-debugging and chained transforms |

## Quick start with Ghidra

![Ghidra guide and cheat sheet](docs/screenshot-guide.png)


1. Install 64-bit Java JDK 21 or later.
2. Download Ghidra from its official release page and extract it to a simple path such as `C:\Tools\ghidra`.
3. Run `ghidraRun.bat`, create a non-shared project, and import a file from `challenges/`.
4. Open the imported program in CodeBrowser and choose **Yes** when prompted to analyze it.
5. Inspect `main`, the decompiler, defined strings, and cross references. The **Ghidra Guide & Cheat Sheet** tab has detailed instructions.

## Download warning

The included Windows executables are unsigned GCC builds. Windows Defender or SmartScreen may show an unrecognized-app or false-positive warning. These files are provided for a learning lab; review the source/build process and use an isolated environment if you are unsure.

## Setup and usage

![Setup and usage](docs/screenshot-setup.png)

## Build locally

Requirements: Node.js 18+ and a GCC-compatible C compiler such as MinGW-w64, GCC, or Clang.

On Windows, run:

```bat
build.cmd
```

On Linux or macOS, run `./build.sh` (the build output uses the host executable format there). The build compiles all 20 challenges, runs validation, refreshes SHA-256 metadata, packages the Windows executables as `challenges/crackme-lab-all-levels.zip`, and generates the encoded solution panel data. The private `solutions/` directory is needed to rebuild the project and is intentionally excluded from Git.

To preview the static site, open the repository root `index.html` directly in a browser or serve the folder with any static file server. No backend is required.

