# Recipes

JMESPath and shell recipes for `minter-cli`. The transaction blocks are for the
user to run manually; the skill must not execute them.

## JMESPath basics

`--patch` is applied to the JSON response before PIP-to-BIP conversion. Quote
expressions in single quotes so the shell does not expand `[]`, `?`, or `|`.

```bash
# One field
minter-cli api status --patch latest_block_height --pretty false

# Nested field
minter-cli api coin BIP --patch reserveBalance --pretty false

# Object construction
minter-cli api candidate <Mp...> \
  --patch '{publicKey: publicKey, status: status, validator: validator, totalStake: totalStake}' \
  --pretty false

# Array projection
minter-cli api candidates --candidate_status validator \
  --patch 'candidates[].publicKey' --pretty false

# Array of objects
minter-cli api candidates --candidate_status validator \
  --patch 'candidates[].{publicKey: publicKey, status: status, totalStake: totalStake}' \
  --pretty false

# Filter by boolean
minter-cli api candidates --patch 'candidates[?validator].publicKey' --pretty false

# Filter by numeric status
minter-cli api candidates --patch 'candidates[?status == `2`].publicKey' --pretty false

# Filter by string
minter-cli api candidates --patch "candidates[?ownerAddress == 'Mx...'].publicKey" --pretty false

# BIP balance of an address
minter-cli api address <Mx...> \
  --patch "balance[?coin.symbol == 'BIP'].value | [0]" --pretty false

# Coins with a positive value
minter-cli api address <Mx...> \
  --patch 'balance[?value > `0`].{symbol: coin.symbol, value: value}' \
  --pretty false

# Count candidates
minter-cli api candidates --patch 'length(candidates)' --pretty false

# Sort by stake, largest first
minter-cli api candidates --candidate_status validator \
  --patch 'reverse(sort_by(candidates, &to_number(totalStake)))[].{publicKey: publicKey, totalStake: totalStake}' \
  --pretty false
```

Notes:

- JMESPath literals such as numbers and booleans use backticks
  (`` `2` ``, `` `true` ``), not quotes. In a shell single-quoted string the
  backticks are literal.
- `--patch` can return a string, number, boolean, array, or object. With
  `--pretty false`, strings are printed bare; other values are JSON-encoded.
- `--patches true` lists property paths and takes precedence over `--patch`.
  It is the quickest way to discover the exact field names.

## Field names

- `api status`: snake_case, for example `latest_block_height`, `catching_up`,
  `public_key`.
- `api candidate`, `api candidates`, `api coin`, `api address`: camelCase, for
  example `publicKey`, `totalStake`, `reserveBalance`, `bipValue`.

If a patch returns `null`, the field name is probably wrong. Run
`--patches true` against the same command.

## Shell pipelines

### Latest block height

```bash
height=$(minter-cli api status --patch latest_block_height --pretty false)
echo "$height"
```

### Node health

```bash
catching_up=$(minter-cli api status --patch catching_up --pretty false)
network=$(minter-cli api status --patch network --pretty false)
printf 'network=%s catching_up=%s\n' "$network" "$catching_up"
```

### Validator public keys

```bash
minter-cli api candidates --candidate_status validator \
  --patch 'candidates[].publicKey' --pretty false
```

### BIP balance

```bash
minter-cli api address <Mx...> \
  --patch "balance[?coin.symbol == 'BIP'].value | [0]" --pretty false
```

### Iterate over validators

```bash
minter-cli api candidates --candidate_status validator \
  --patch 'candidates[].publicKey' --pretty false \
  | jq -r '.[]' \
  | while read -r public_key; do
      minter-cli api candidate "$public_key" \
        --patch '{publicKey: publicKey, status: status, validator: validator}' \
        --pretty false
      printf '\n'
    done
```

The `jq` step is only for splitting the JSON array; the CLI itself does not
require `jq`.

### Save a snapshot

```bash
minter-cli api candidates --candidate_status validator --pretty true \
  > "candidates-$(date +%Y%m%d-%H%M%S).json"
```

## Wallet checks

```bash
# Safe summary: path, chain_id, set/not set, derived address
minter-cli config wallet

# Effective config with defaults
minter-cli config all
```

Do not read the config file directly. If the address is missing or shows
`error:`, ask the user to fix the wallet section locally.

Config setup flow for the user:

1. `minter-cli config init` if no config exists.
2. Edit the user config locally (`~/.config/minter-cli/config.yml` on Linux and
   macOS, `%APPDATA%\minter-cli\config.yml` on Windows, or a project
   `config.yml`).
3. Keep exactly one of `wallet.seed_phrase` and `wallet.private_key`.
4. Set `wallet.chain_id`: `1` for mainnet, `2` for testnet. The generated
   template uses `1`.
5. Restrict permissions, for example `chmod 600 ~/.config/minter-cli/config.yml`.
6. Never paste the mnemonic or private key into a chat or issue.

## Manual transaction checklists

### Send coins

Before handing the command to the user, confirm:

- [ ] `config wallet` shows a configured wallet and the expected address.
- [ ] `chain_id` matches the network the user intends to use.
- [ ] The sender has enough BIP for the amount plus fee:
      `minter-cli api address <sender> --patch "balance[?coin.symbol == 'BIP'].value | [0]" --pretty false`.
- [ ] Recipient starts with `Mx` and the full address is correct.
- [ ] Amount and symbol are correct.
- [ ] The user understands the operation is irreversible.

Command for the user:

```bash
minter-cli wallet send <recipient> <amount> <symbol>
```

The CLI asks for confirmation, then prints only the transaction hash. The user
may add `-y` themselves; the skill must not add it.

### Enable or disable a candidate

Before handing the command to the user, confirm:

- [ ] Public key starts with `Mp` and matches the intended candidate.
- [ ] `api candidate <public_key>` returns the expected candidate.
- [ ] The candidate is not already in the requested `on`/`off` state.
- [ ] The configured wallet address equals the candidate's `ownerAddress` or
      `controlAddress`; otherwise the node rejects the transaction.
- [ ] Action is exactly `on` or `off`.
- [ ] The wallet and `chain_id` are correct and has enough BIP for the fee.
- [ ] The user understands the transaction costs a fee.

Command for the user:

```bash
minter-cli cmd set_candidate <public_key> on
```

The CLI asks for confirmation, then prints the transaction hash. The user may
add `-y` themselves; the skill must not add it.

### Generate a wallet

Do not run this in an agent session. Hand the command to the user:

```bash
minter-cli wallet generate
```

Warn that it prints the mnemonic and private key. The user should run it in a
private terminal, store the mnemonic offline, and never paste it into the chat.
It does not write the config, so the user must add the secret manually and verify
the address with `config wallet`.

## Troubleshooting

```bash
# Exact flags for the installed version
minter-cli api candidates --help

# Discover response fields
minter-cli api address <Mx...> --patches true

# Check the configured API URL without revealing secrets
minter-cli config all

# Check the version
minter-cli version
```

Common causes:

- `--patches` without a value: use `--patches true`.
- `--pretty false` with a wrong field name: the patch returns `null`; discover
  fields first.
- `Invalid mnemonic phrase`: the config still has the placeholder or an invalid
  phrase; fix it locally.
- `Config file not found`: a non-default `--config` path does not exist.
- API timeout: check `minter.urlapi`, network access, and node status.
- Interactive prompt hangs in a non-TTY environment: the user should run the
  command in their terminal.
