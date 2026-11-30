# minter-cli
Command-line tool for Minter Blockchain

```bash
$ minter-cli -h
Usage: minter-cli [options] [command]

Options:
  -h, --help      Display help for command

Commands:
  version         Show app version
  api             Api v2 for Minter Node
  wallet          Wallet utility functions
  config          Config utilities
  help [command]  display help for command
```

## Features

- Auto-conversion from PIP to BIP
- [JMESPath](https://jmespath.org) support for advanced filtering
- Human-readable and raw output formats
- Mimics the official HTTP API structure
- Cross-platform

## Install

Requires **Node.js ≥ 20**

```bash
npm i -g minter-cli
```

On the first run, the CLI creates a user config file automatically. You can also create `config.yml` in the working directory or use `minter-cli config init`. See [YAML Config](#yaml-config).

## Run Without Installation

```bash
npx minter-cli
```

## Basic Usage

```bash
minter-cli api candidate Mp12345bf7d1c833701ea490c2e77430486922a9fbef713b933cc3b32700f27777
```

## Candidates List

```bash
minter-cli api candidates --patch 'candidates[].publicKey'
```

## Coin Info

```bash
minter-cli api coin BIP
minter-cli api coin BIP --patch volume --pretty false
```

## Usage in Bash Scripts

```bash
status=$(minter-cli api candidate Mp12345bf7d1c833701ea490c2e77430486922a9fbef713b933cc3b32700f27777 --patch status --pretty false)
echo $status
```

## JMESPath Support

```bash
minter-cli api candidate Mp12345bf7d1c833701ea490c2e77430486922a9fbef713b933cc3b32700f27777 --not_show_stakes false --patch "stakesList[?owner == 'Mx0903ab168597a7c86ad0d4b72424b3632be0af1b']"
```

## YAML Config

The default `--config` value is `config.yml`. The CLI looks for it in the working directory first, then in the user config directory:

- **Linux/macOS:** `$XDG_CONFIG_HOME/minter-cli/config.yml`, or `~/.config/minter-cli/config.yml` when `XDG_CONFIG_HOME` is not set.
- **Windows:** `%APPDATA%\minter-cli\config.yml`.

If no config is found, the CLI downloads the default `minter.urlapi` from
[counters/minter-config](https://raw.githubusercontent.com/counters/minter-config/main/minter-cli/config/config.yml)
and creates the user config file. If the download fails, it falls back to `http://127.0.0.1:8843/v2` and prints a warning.

Use `minter-cli config init` to create the user config explicitly. The command never overwrites an existing file. To use another file, pass `--config <path>` to any command; a non-default path must exist.

The generated config contains the API URL plus a placeholder wallet section (`chain_id: 1`, `seed_phrase: one two ...`) that mirrors the remote template:

```yaml
wallet:
  chain_id: 1
  seed_phrase: one two ... # this SECRET !!!
```

Replace `wallet.seed_phrase` (or set `wallet.private_key` instead) before using the `wallet` commands — with the untouched placeholder they fail with `Invalid mnemonic phrase`. Note the generated `chain_id: 1` selects the mainnet, while the code default is `2`. [Full config example](example.yml)

```yaml
minter:
  urlapi: 'https://api-minter.mnst.club/v2'
wallet:
  seed_phrase: one two 000 .... # this SECRET !!!
```

## Inspecting the Config

`minter-cli config all` prints the effective config, including default values, and the path of the file in use. `minter-cli config wallet` prints only the wallet section.

Neither command ever prints `seed_phrase` or `private_key` values: it shows whether each is set and the address derived from it.

```bash
$ minter-cli config wallet
Config: /home/user/.config/minter-cli/config.yml

Wallet
chain_id: 2
seed_phrase: set
private_key: not set
Address: Mx0e31...
```


## @TODO (Maybe..)

- Install a test, local or master node
- Launching open source applications (example: wallets)
- Support for modules from other developers
