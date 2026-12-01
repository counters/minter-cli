# minter-cli command reference

Command tree and option matrix for `minter-cli` 0.2.x. Verify with
`minter-cli <command> --help` when the installed version differs.

## Global

```text
minter-cli [options] [command]

Commands:
  version         Show app version
  api             Api v2 for Minter Node
  cmd             Blockchain transaction commands
  wallet          Wallet utility functions
  config          Config utilities
  help [command]  display help for command
```

Running a parent command without a subcommand prints its help. Every command
supports `-h, --help`.

## Common options

| Option | Commands | Notes |
| --- | --- | --- |
| `-c, --config <path>` | `api *`, `cmd set_candidate`, `wallet send`, `config all`, `config wallet` | Default `config.yml`. A non-default path must exist. |
| `-p, --patch <jmespath>` | `api *`, `cmd set_candidate` | Apply a JMESPath expression to the response before printing. |
| `-pl, --patches <boolean>` | `api *`, `cmd set_candidate` | Print property paths. Pass `--patches true`; the value is required. |
| `--pretty <boolean>` | `api *`, `cmd set_candidate`, `wallet send` | Default `true`. Pass `--pretty false` for compact JSON. |
| `--skip_pip2bip` | `api *` | Bare flag. Disables the automatic PIP-to-BIP conversion. Not available on `cmd set_candidate`. |
| `--height <number>` | `api candidate`, `api candidates`, `api coin`, `api address` | Query a historical state. Optional. |
| `--not_show_stakes <boolean>` | `api candidate`, `api candidates` | Default `true`. Pass `false` to include stakes. |
| `--include_stakes <boolean>` | `api candidates` | Default `false`. Pass `true` to include stakes. |
| `--candidate_status <status>` | `api candidates` | `all`, `off`, `on`, or `validator`. |
| `-d, --delegated <boolean>` | `api address` | Default `false`. Include delegated amounts when supported by the node. |
| `-y, --no-interactive` | `cmd set_candidate`, `wallet send` | Skips the confirmation prompt. The skill must not add this flag; the user decides. |

Boolean options are parsed as JSON booleans, so a value is required:
`--pretty false`, `--patches true`, `--not_show_stakes false`,
`--include_stakes true`, `--delegated true`. `--skip_pip2bip` is the exception:
it is a bare flag.

## version

```bash
minter-cli version
```

Prints `minter-cli version <semver>`.

## api

```bash
minter-cli api <subcommand> [arguments] [options]
```

All API subcommands read the node URL from `minter.urlapi` in the config.

### api candidate `<public_key>`

Candidate info by public key (`Mp` followed by 64 hex characters).

```bash
minter-cli api candidate Mp629b5528f09d1c74a83d18414f2e4263e14850c47a3fac3f855f200111111111
```

Extra options: `--height`, `--not_show_stakes`.

Response fields are camelCase:

```text
id, rewardAddress, ownerAddress, controlAddress, totalStake, publicKey,
commission, usedSlots, uniqUsers, minStake, stakes, status, validator,
jailedUntil
```

`totalStake` and stake amounts are converted to BIP unless `--skip_pip2bip` is
used. `status` is a numeric protobuf enum; `validator` is a boolean.

### api candidates

List candidates.

```bash
minter-cli api candidates --candidate_status validator --patch 'candidates[].publicKey' --pretty false
```

Extra options: `--include_stakes`, `--not_show_stakes`, `--candidate_status`,
`--height`.

Response: `{ "candidates": [ ... ] }`. Each candidate has the same shape as
`api candidate`. Use `--patches true` to discover fields.

### api coin `<symbol>`

Coin info by symbol, for example `BIP`.

```bash
minter-cli api coin BIP --patch '{symbol: symbol, volume: volume, reserveBalance: reserveBalance}' --pretty false
```

Extra options: `--height`.

Response fields are camelCase:

```text
id, name, symbol, volume, crr, reserveBalance, maxSupply, ownerAddress,
mintable, burnable
```

Long numeric amounts are converted to BIP unless `--skip_pip2bip` is used. For
example, `maxSupply` for BIP is `10000000000` by default and
`10000000000000000000000000000` with `--skip_pip2bip`.

### api address `<address>`

Coins, balances, and related data for an address (`Mx` followed by 40 hex
characters).

```bash
minter-cli api address Mx0903ab168597a7c86ad0d4b72424b3632be0af1b
```

Extra options: `--height`, `--delegated`.

In the current SDK response the top-level field is `balance`, an array:

```json
[
  {
    "coin": { "id": 0, "symbol": "BIP" },
    "value": 962655.2328056055,
    "bipValue": 962655.2328056055
  }
]
```

`value` is the amount of that coin; `bipValue` is that amount expressed in BIP.
Neither is a wallet total. Use `--patches true` to see what the node actually
returns; do not assume `transactionCount` is present.

### api status

Node status.

```bash
minter-cli api status --patch latest_block_height --pretty false
```

Response fields are snake_case:

```text
version, network, initial_height, latest_block_hash, latest_app_hash,
latest_block_height, latest_block_time, keep_last_states, total_slashed,
current_emission, catching_up, public_key, node_id, moniker
```

`total_slashed` and `current_emission` may be converted to BIP by default.

### api set_candidate (deprecated)

Hidden alias of `cmd set_candidate`. It prints a deprecation warning and will be
removed after the next release. Use `cmd set_candidate` instead.

## cmd

```bash
minter-cli cmd <subcommand> [arguments] [options]
```

### cmd set_candidate `<public_key> <action>`

Enable (`on`) or disable (`off`) a validator candidate. Requires a configured
wallet.

```bash
minter-cli cmd set_candidate Mp629b5528f09d1c74a83d18414f2e4263e14850c47a3fac3f855f200111111111 on
```

Options: `-c/--config`, `-p/--patch`, `-pl/--patches`, `--pretty`,
`-y/--no-interactive`.

Behavior: validates that the action is exactly `on` or `off`, loads the wallet,
asks for confirmation unless `-y` is passed, submits the transaction, and
prints the transaction hash. `--patch`, `--patches`, and `--pretty` affect the
printed result. `--skip_pip2bip` is not supported.

The transaction is accepted only from the candidate's `ownerAddress` or
`controlAddress`. Check them with `api candidate` and compare with the address
from `config wallet` before handing the command to the user. The node rejects a
transaction from any other address, and the fee may still be charged. If the
candidate is already in the requested state, a transaction is unnecessary.

The skill must never run this command; prepare it for the user.

## wallet

```bash
minter-cli wallet <subcommand> [arguments] [options]
```

### wallet generate

Generates a random BIP39 wallet and prints three lines:

```text
<address>
<mnemonic>
<private key>
```

This prints secrets. Do not run it in an agent session; ask the user to run it
locally and store the mnemonic securely. It does not write the config: the user
must add exactly one of `wallet.seed_phrase` or `wallet.private_key` and then
check the address with `config wallet`.

### wallet send `<recipient> <amount> <symbol>`

Send coins or tokens from the configured wallet.

```bash
minter-cli wallet send Mx0903ab168597a7c86ad0d4b72424b3632be0af1b 1 BIP
```

Options: `-c/--config`, `--pretty`, `-y/--no-interactive`.

Behavior: loads the wallet, asks for confirmation unless `-y` is passed,
submits the transaction, and prints only the transaction hash. `--pretty` does
not visibly change the output. `--patch` and `--patches` are not supported.
Check the sender's BIP balance with `api address` before handing off the command;
the wallet must cover the amount plus fee.

The skill must never run this command; prepare it for the user.

## config

```bash
minter-cli config <subcommand> [options]
```

### config init

Creates the user config file if it does not exist. Never overwrites an existing
file. Prints the path and a reminder to replace `wallet.seed_phrase`.

### config all

Prints the effective config including defaults, plus the config path.

Options: `-c/--config`.

### config wallet

Prints only the wallet section, the config path, and the derived address.

Options: `-c/--config`.

Example output:

```text
Config: /home/user/.config/minter-cli/config.yml

Wallet
chain_id: 2
seed_phrase: set
private_key: not set
Address: Mx9858effd232b4033e47d90003d41ec34ecaeda94
```

Neither `config all` nor `config wallet` prints `seed_phrase` or `private_key`
values. They show `set` / `not set` and the derived address, or
`Address: error: ...` when the configured secret is invalid.

## Config resolution and defaults

Search order for the default `--config config.yml`:

1. `config.yml` in the current working directory.
2. The user config:
   - Linux/macOS: `$XDG_CONFIG_HOME/minter-cli/config.yml` or
     `~/.config/minter-cli/config.yml`.
   - Windows: `%APPDATA%\minter-cli\config.yml`.

If neither exists, the CLI downloads the default template from
`counters/minter-config` and writes the user config. If the download fails, it
falls back to `http://127.0.0.1:8843/v2` and prints a warning.

Defaults when a section or key is missing:

| Key | Default |
| --- | --- |
| `minter.urlapi` | `http://127.0.0.1:8843/v2` |
| `minter.timeout` | `60` seconds |
| `minter.grpc` | `false` |
| `minter.grpc_hostname` | `127.0.0.1` |
| `minter.grpc_port` | `8842` |
| `minter.grpc_deadline` | `30000` |
| `wallet.chain_id` | `2` |

The generated template uses `wallet.chain_id: 1` and a placeholder mnemonic
(`one two ...`), so wallet commands fail until the user replaces it. Set either
`wallet.seed_phrase` or `wallet.private_key`, never both.

## Output details

- `--pretty false` uses `process.stdout.write` and may not end with a newline.
  Shell command substitution still works.
- If `--patch` returns a string, `--pretty false` prints it without JSON quotes.
  Numbers, booleans, arrays, and objects are JSON-encoded.
- `--patches true` takes precedence over `--patch`; it prints property paths one
  per line, not JSON.
- PIP-to-BIP conversion runs after `--patch` is applied.
- API subcommands often print errors with `console.log` and return normally, so
  the process may exit with code 0 on an API error. Check the output, not only
  the exit code. Config commands set a non-zero exit code on failure.
