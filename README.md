# minter-cli

[![Build](https://github.com/counters/minter-cli/actions/workflows/ci.yml/badge.svg)](https://github.com/counters/minter-cli/actions/workflows/ci.yml)

`minter-cli` is a command-line client for the Minter blockchain. It exposes the
Minter Node API v2 as `api` subcommands, provides `cmd` transaction commands and
`wallet` utilities for generating keys and sending transactions, and manages the
CLI configuration. API responses are converted from PIP to BIP by default, can
be filtered with [JMESPath](https://jmespath.org), and can be printed as
formatted or compact JSON.

```bash
$ minter-cli -h
Usage: minter-cli [options] [command]

Options:
  -h, --help      display help for command

Commands:
  version         Show app version
  api             Api v2 for Minter Node
  cmd             Blockchain transaction commands
  wallet          Wallet utility functions
  config          Config utilities
  help [command]  display help for command
```

## Features

- Query candidate info, candidate lists, coin info, address balances and node status through `api`
- Send coins or tokens and enable or disable a validator candidate
- Generate wallets from a BIP39 mnemonic phrase
- Create and inspect config files without printing secret keys
- Automatic PIP to BIP conversion for API queries, with an opt-out flag
- [JMESPath](https://jmespath.org) filtering and property listing
- Human-readable or compact JSON output
- API read subcommands mirror the official Minter Node API v2 endpoint names
- Cross-platform

## Install

Requires **Node.js ≥ 22**

```bash
npm i -g minter-cli
```

On the first command that needs the config, the CLI creates a user config file
automatically. You can also create `config.yml` in the working directory or use
`minter-cli config init`. See [YAML Config](#yaml-config).

## Run Without Installation

```bash
npx minter-cli
```

## Use with AI Agents

The repository includes an agent skill for `minter-cli` in
[`skills/minter-cli`](skills/minter-cli). It teaches agents to run read-only API
queries, filter responses with JMESPath, inspect the config safely, and prepare
`wallet send` / `cmd set_candidate` commands for you to run manually. The skill
never sends transactions or prints seed phrases.

Install it with the [skills CLI](https://skills.sh) (Node.js ≥ 22.20 for the
installer):

```bash
npx skills add counters/minter-cli --skill minter-cli -g
```

Or install directly from the skill folder:

```bash
npx skills add https://github.com/counters/minter-cli/tree/main/skills/minter-cli
```

Choose your agent during installation, or pass `-a <agent>` explicitly, for
example `-a opencode`.

## Basic Usage

```bash
minter-cli <command> [subcommand] [arguments] [options]
minter-cli <command> [subcommand] --help
```

### Command Overview

| Command   | Subcommands                                             | Description                                 |
| --------- | ------------------------------------------------------- | ------------------------------------------- |
| `version` | —                                                       | Print the CLI version.                      |
| `api`     | `candidate`, `candidates`, `coin`, `address`, `status` | Query API v2.                               |
| `cmd`     | `set_candidate`                                         | Submit blockchain transactions.             |
| `wallet`  | `generate`, `send`                                      | Generate a wallet or send a transaction.    |
| `config`  | `init`, `all`, `wallet`                                 | Create or inspect the YAML config.          |

### Common Options

Options shared by more than one command are documented here once. Every command
supports `-h, --help`.

**Config**

`-c, --config <path>` — path to the YAML config (default: `config.yml`).
Available on all `api` and `cmd` subcommands, `wallet send`, `config all`, and
`config wallet`. When the default is used, the CLI looks for `config.yml` in the
working directory first, then in the user config directory, and creates the user
config if needed. A non-default path must exist. This option is not available on
`config init`, `wallet generate`, or `version`. See [YAML Config](#yaml-config).

**API Output**

The following options are available on `api candidate`, `api candidates`,
`api coin`, `api address`, and `api status`:

- `-p, --patch <jmespath>` — apply a JMESPath expression to the response
- `-pl, --patches <boolean>` — print the flat list of response property paths instead of the response; pass `true` explicitly (`--patches true`)
- `--pretty <boolean>` — pretty-print JSON (default: `true`); pass `false` for compact output
- `--skip_pip2bip` — skip the automatic PIP to BIP conversion

`cmd set_candidate` supports `--config`, `--patch`, `--patches`, and `--pretty`,
but not `--skip_pip2bip`. `wallet send` accepts `--config` and `--pretty`, but
prints only the transaction hash.

**API Query**

- `--height <number>` — blockchain state height for the request; optional, the node's latest state is used by default. Available on `api candidate`, `api candidates`, `api coin`, and `api address`
- `--not_show_stakes <boolean>` — omit the stakes list (default: `true`); pass `false` to include stakes. Available on `api candidate` and `api candidates`

**Confirmation**

`-y, --no-interactive` — skip the confirmation prompt. Available on
`cmd set_candidate` and `wallet send`.

**Boolean Values**

Boolean options are parsed as JSON booleans, so pass an explicit value:
`--pretty false`, `--not_show_stakes false`, `--include_stakes true`,
`--delegated true`, `--patches true`. `--skip_pip2bip` is a bare flag.

### api

`minter-cli api <subcommand> [arguments] [options]`

#### `api candidate <public_key>`

Returns candidate info by public key.

No additional command-specific options.

```bash
minter-cli api candidate Mp12345bf7d1c833701ea490c2e77430486922a9fbef713b933cc3b32700f27777
```

#### `api candidates`

Returns a list of candidates.

Additional command-specific options:

- `--include_stakes <boolean>` — include stakes (default: `false`)
- `--candidate_status <status>` — filter by `all`, `off`, `on`, or `validator`

```bash
minter-cli api candidates --candidate_status validator
```

#### `api coin <symbol>`

Returns information about a coin by its symbol.

No additional command-specific options.

```bash
minter-cli api coin BIP
```

#### `api address <address>`

Returns the coins list, balance, and transaction count of an address.

Additional command-specific options:

- `-d, --delegated <boolean>` — include delegated amounts (default: `false`)

```bash
minter-cli api address Mx0903ab168597a7c86ad0d4b72424b3632be0af1b
```

#### `api status`

Returns node status including the public key and latest block.

No command-specific options.

```bash
minter-cli api status
```

### cmd

`minter-cli cmd <subcommand> [arguments] [options]`

#### `cmd set_candidate <public_key> <action>`

Enables or disables a validator candidate. `action` must be `on` or `off`. The
command uses the wallet from the config, so `wallet.seed_phrase` or
`wallet.private_key` must be set.

Command-specific options:

- `-y, --no-interactive` — skip confirmation

```bash
minter-cli cmd set_candidate Mp12345bf7d1c833701ea490c2e77430486922a9fbef713b933cc3b32700f27777 on
```

### wallet

#### `wallet generate`

Generates a wallet from a random BIP39 mnemonic phrase and prints the address,
mnemonic, and private key. Store this output securely: anyone with the mnemonic
or private key controls the wallet.

No command-specific options.

```bash
minter-cli wallet generate
```

#### `wallet send <recipient> <amount> <symbol>`

Sends coins or tokens from the configured wallet.

Command-specific options:

- `-y, --no-interactive` — skip confirmation

Uses `--config` and accepts `--pretty`, but prints only the transaction hash.

```bash
minter-cli wallet send Mx0903ab168597a7c86ad0d4b72424b3632be0af1b 1 BIP -y
```

### config

`config init` creates the user config file if it does not exist and never
overwrites an existing file. `config all` shows the effective config and the
path of the file in use. `config wallet` shows only the wallet section.

`config all` and `config wallet` accept `-c, --config <path>`.

```bash
minter-cli config init
minter-cli config all
minter-cli config wallet
```

### version

```bash
minter-cli version
```

### Examples

**JMESPath filtering**

```bash
minter-cli api candidates --patch 'candidates[].publicKey'
minter-cli api coin BIP --patch volume --pretty false
minter-cli api candidate Mp12345bf7d1c833701ea490c2e77430486922a9fbef713b933cc3b32700f27777 --not_show_stakes false --patch "stakesList[?owner == 'Mx0903ab168597a7c86ad0d4b72424b3632be0af1b']"
```

**Property paths**

```bash
minter-cli api candidate Mp12345bf7d1c833701ea490c2e77430486922a9fbef713b933cc3b32700f27777 --patches true
```

**Bash scripts**

```bash
status=$(minter-cli api candidate Mp12345bf7d1c833701ea490c2e77430486922a9fbef713b933cc3b32700f27777 --patch status --pretty false)
echo "$status"
```

## YAML Config

The default `--config` value is `config.yml`. The CLI looks for it in the working directory first, then in the user config directory:

- **Linux/macOS:** `$XDG_CONFIG_HOME/minter-cli/config.yml`, or `~/.config/minter-cli/config.yml` when `XDG_CONFIG_HOME` is not set.
- **Windows:** `%APPDATA%\minter-cli\config.yml`.

If no config is found, the CLI downloads the default `minter.urlapi` from
[counters/minter-config](https://raw.githubusercontent.com/counters/minter-config/main/minter-cli/config/config.yml)
and creates the user config file. If the download fails, it falls back to `http://127.0.0.1:8843/v2` and prints a warning.

Use `minter-cli config init` to create the user config explicitly. The command never overwrites an existing file. To use another file, pass `--config <path>` to a command that accepts it; a non-default path must exist.

The generated config contains the API URL plus a placeholder wallet section (`chain_id: 1`, `seed_phrase: one two ...`) that mirrors the remote template:

```yaml
wallet:
  chain_id: 1
  seed_phrase: one two ... # this SECRET !!!
```

Replace `wallet.seed_phrase` (or set `wallet.private_key` instead) before using `wallet send` or `cmd set_candidate` — with the untouched placeholder they fail with `Invalid mnemonic phrase`. Note the generated `chain_id: 1` selects the mainnet, while the code default is `2`. [Full config example](example.yml)

```yaml
minter:
  urlapi: 'https://api-minter.mnst.club/v2'
wallet:
  seed_phrase: one two 000 .... # this SECRET !!!
```

### Secrets from a file

`wallet.seed_phrase` and `wallet.private_key` may hold a `file://` reference instead of the value itself: such a value is read as a UTF-8 text file, and the trailing newline is trimmed. The path may be absolute or relative to the current working directory.

```yaml
wallet:
  chain_id: 1
  seed_phrase: file:///home/user/.minter/seed.txt
#  private_key: file://./private.key
```

Keep the referenced file private (`chmod 600`) and out of git. Exactly one of `seed_phrase` and `private_key` may be set, inline or as a `file://` reference. If the file cannot be read, the command reports `Cannot read wallet.seed_phrase file: ...` (or `wallet.private_key`) and exits with code 1.

## Inspecting the Config

`minter-cli config all` prints the effective config, including default values, and the path of the file in use. `minter-cli config wallet` prints only the wallet section.

Neither command ever prints `seed_phrase` or `private_key` values: it shows whether each is set and the address derived from it. A `file://` reference shows as `set` as well — the path and the file content are never printed.

```bash
$ minter-cli config wallet
Config: /home/user/.config/minter-cli/config.yml

Wallet
chain_id: 2
seed_phrase: set
private_key: not set
Address: Mx0e31...
```

## Release Manifest

Every stable release publishes `latest.json` with the package version, release
notes, npm tarball SHA-256, and a Sigstore signature. The manifest describes the
npm package, not the agent skill bundle.

```bash
curl -fsSLO https://github.com/counters/minter-cli/releases/latest/download/latest.json
curl -fsSLO https://github.com/counters/minter-cli/releases/latest/download/latest.json.sigstore.json
```

Verify the manifest with [cosign](https://docs.sigstore.dev/cosign/):

```bash
cosign verify-blob latest.json \
  --bundle latest.json.sigstore.json \
  --certificate-identity-regexp '^https://github\.com/counters/minter-cli/\.github/workflows/npm-publish\.yml@refs/tags/v' \
  --certificate-oidc-issuer https://token.actions.githubusercontent.com
```

The `npm.integrity` field is the sha512 integrity value that npm checks during
installation. Use `npm.sha256` to verify the downloaded tarball manually:

```bash
url=$(jq -r '.npm.tarball' latest.json)
sha256=$(jq -r '.npm.sha256' latest.json)
curl -fsSL "$url" -o minter-cli.tgz
echo "$sha256  minter-cli.tgz" | sha256sum -c -
```

On macOS, use `shasum -a 256 -c -` instead of `sha256sum -c -`.

## @TODO (Maybe..)

- Install a test, local or master node
- Launching open source applications (example: wallets)
- Support for modules from other developers
