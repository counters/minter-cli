---
name: minter-cli
description: Use minter-cli whenever the user asks about the Minter blockchain, validator candidates, coin or address balances, node status, BIP or custom coin transfers, or the minter-cli command line. Covers read-only API queries, JMESPath filtering, PIP-to-BIP conversion, config and wallet checks, and preparing state-changing commands for the user to run manually. Also triggers on Russian requests mentioning Minter, кандидат, кошелёк, баланс, транзакция, отправка BIP, or Mx/Mp addresses, even if the user does not name the CLI.
license: Apache-2.0
compatibility: Requires Node.js >= 20 and minter-cli installed (npm i -g minter-cli). The skills CLI installer requires Node.js >= 22.20.
---

# Minter CLI

`minter-cli` is a command-line client for the Minter blockchain. Use it for
read-only API v2 queries, config and wallet inspection, and preparing
transactions. Read `references/commands.md` for the full command and option
matrix, and `references/recipes.md` for JMESPath and shell recipes.

## Hard rules

1. **Never execute state-changing commands.** Do not run
   `minter-cli wallet send` or `minter-cli cmd set_candidate`, even with `-y`.
   Prepare the exact command, explain what it will do, and ask the user to run
   it in their own terminal. The user must confirm the transaction.
2. **Never run `minter-cli wallet generate`** in an agent session. It prints the
   mnemonic and private key into the transcript. Ask the user to run it locally
   and store the output securely.
3. **Never read or print `config.yml`.** It may contain a real seed phrase or
   private key. Use `minter-cli config wallet` or `minter-cli config all`; they
   mask secrets. Do not use `cat`, `less`, `grep`, an editor, or a generic file
   reader on the config file.
4. **Never ask the user to paste a seed phrase or private key into the chat.**
   If the wallet is not configured, describe the `wallet` section and ask the
   user to edit the config locally.
5. **Do not add `-y` / `--no-interactive`** to any command. Let the user decide
   whether to skip confirmation when they run it.
6. If a command is not covered here, run `minter-cli <command> --help` before
   suggesting flags. The installed version may be newer or older than this
   skill.

## Preflight

```bash
minter-cli version
minter-cli --help
```

If `minter-cli` is not found, suggest `npm i -g minter-cli` (Node.js >= 20) or
`npx minter-cli`. Do not install it globally without the user's consent.

Config resolution: `config.yml` in the current directory first, then the user
config (`$XDG_CONFIG_HOME/minter-cli/config.yml` or
`~/.config/minter-cli/config.yml`; `%APPDATA%\minter-cli\config.yml` on
Windows). `-c/--config <path>` selects another file; a non-default path must
exist. If no config exists, the CLI may download the default one. Do not assume
the download succeeded; check the command output.

## Read-only queries

All API reads support `-c/--config`, `-p/--patch <jmespath>`,
`-pl/--patches <boolean>`, `--pretty <boolean>`, and usually `--height
<number>`. Boolean options require an explicit value: `--pretty false`,
`--patches true`, `--not_show_stakes false`.

- Node status: `minter-cli api status --patch latest_block_height --pretty false`.
  Status fields are snake_case (`latest_block_height`, `catching_up`,
  `public_key`).
- Candidate by public key:
  `minter-cli api candidate <Mp...> --patch '{publicKey: publicKey, status: status, validator: validator, totalStake: totalStake}' --pretty false`.
- Candidate list:
  `minter-cli api candidates --candidate_status validator --patch 'candidates[].publicKey' --pretty false`.
  Statuses: `all`, `off`, `on`, `validator`.
- Coin:
  `minter-cli api coin BIP --patch '{symbol: symbol, volume: volume, reserveBalance: reserveBalance}' --pretty false`.
- Address:
  `minter-cli api address <Mx...> --patch 'balance[].{symbol: coin.symbol, value: value, bipValue: bipValue}' --pretty false`.
  The response contains a `balance` array, not a single balance.
- Field discovery: append `--patches true` to print property paths. It ignores
  `--pretty` and prints one path per line.

gRPC-backed responses (`candidate`, `candidates`, `coin`, `address`) use
camelCase fields; `api status` uses snake_case. Run `--patches true` when unsure.

## PIP to BIP

PIP-to-BIP conversion is on by default. The CLI recursively converts long
numeric strings (12 or more digits), so `1000000000000000000` becomes `1`. Use
`--skip_pip2bip` only when the user explicitly needs raw base units, for
example to compare with a raw API response or a contract.

Do not convert twice: if the output is already a decimal, do not divide again.
`minter-cli api address` returns per-coin `value` and `bipValue`; `bipValue` is
the BIP equivalent of that coin's value, not the wallet's total BIP balance. If
the user asks "how much BIP do I have", look for the BIP entry in `balance`, or
sum only what the user asked for. Do not assume a top-level balance field.

## Config and wallet

- `minter-cli config wallet` prints the config path, `chain_id`, whether
  `seed_phrase` and `private_key` are set, and the derived address. Use it to
  check wallet readiness.
- `minter-cli config all` prints the effective config with defaults and the same
  masked wallet summary.
- `minter-cli config init` creates the user config if it does not exist; only
  run it if the user asks. It never overwrites an existing file.
- A generated config contains a placeholder mnemonic (`one two ...`) and
  `chain_id: 1`; wallet commands fail until the user replaces it. "seed_phrase:
  set" alone does not prove the mnemonic is valid; `config wallet` shows
  `Address: error: ...` for an invalid phrase.
- If both `seed_phrase` and `private_key` are set, config loading fails. Tell the
  user to keep exactly one.

## Manual transaction hand-off

The skill prepares commands but never executes them. Before preparing any
transaction, verify that the wallet is configured and has enough BIP to pay the
amount plus the fee.

### Send coins

1. Confirm the recipient (`Mx...`), amount, symbol, and network (`chain_id` from
   `config wallet`).
2. Check that the wallet is configured with `config wallet`, without printing
   secrets.
3. Check the sender balance with a read-only query and compare it with the
   amount plus fee:

   ```bash
   minter-cli api address <sender Mx...> \
     --patch "balance[?coin.symbol == 'BIP'].value | [0]" --pretty false
   ```

   If the result is `null`, `0`, or lower than the amount plus fee, stop and tell
   the user to top up the wallet. A transaction that cannot pay the fee is
   rejected.
4. Check that the recipient is a valid `Mx...` address. Optionally query
   `api address <recipient>` to confirm it exists, but do not treat a successful
   query as proof that the address is the intended one.
5. Show the command:

   ```bash
   minter-cli wallet send <recipient> <amount> <symbol>
   ```

6. Explain that the CLI asks for confirmation and then prints only the
   transaction hash. The operation is irreversible; verify the address
   character by character.
7. Ask the user to run it in their terminal and share the hash or error. Do not
   add `-y`; the user may add it themselves if they understand the risk.
8. If the user wants a different config, add `--config <path>` to the command.

### Enable or disable a candidate

1. Verify the public key (`Mp...`) and the action (`on` or `off`).
2. Read the candidate and its current state:

   ```bash
   minter-cli api candidate <public_key> \
     --patch '{publicKey: publicKey, status: status, validator: validator, ownerAddress: ownerAddress, controlAddress: controlAddress}' \
     --pretty false
   ```

   `status: 2` / `validator: true` means the candidate is already `on`; `status:
   1` means `off`. If the candidate is already in the requested state, say so
   and explain that a transaction is unnecessary (the fee would still be
   charged).
3. Get the configured wallet address from `config wallet`. The transaction is
   accepted only from the candidate's `ownerAddress` or `controlAddress`. If the
   wallet address is neither, warn that the node will reject the transaction
   (the fee may still be charged) and help the user switch to the correct
   wallet or config before handing off the command.
4. Show the command:

   ```bash
   minter-cli cmd set_candidate <public_key> on
   ```

5. Explain that this submits a transaction from the configured wallet, costs a
   fee, and can be reversed with the opposite action.
6. Ask the user to run it and share the hash. Never add `-y`.
7. The old `api set_candidate` alias is deprecated; use `cmd set_candidate`.

### Generate a wallet

Do not run `minter-cli wallet generate`: its output contains the mnemonic and
private key. Ask the user to run it locally in a private terminal, save the
mnemonic offline, and never paste it into the chat. The command only prints the
address, mnemonic, and private key; it does not write the config. Tell the user
to add exactly one of `wallet.seed_phrase` or `wallet.private_key` to the config
themselves and then verify the address with `config wallet`.

## Troubleshooting

| Symptom | What to do |
| --- | --- |
| `minter-cli: command not found` | `npm i -g minter-cli` (Node.js >= 20) or `npx minter-cli`. |
| `Config file not found: ...` | A non-default `--config` path must exist; create it or omit the flag. |
| `Invalid mnemonic phrase` | The config still has the placeholder; ask the user to replace `wallet.seed_phrase` locally. Do not read the file. |
| API request fails or times out | Check `config all` for `minter.urlapi`, network access, and the node status. Do not guess a different endpoint unless the user asks. |
| `--pretty false` prints nothing useful | Use `--patch` to select a field; `--patches true` lists available paths. |
| `--patches` alone fails | Pass an explicit boolean: `--patches true`. |
| Unknown option | Check `minter-cli <command> --help`; the skill may be older than the installed CLI. |
| Transaction prompt hangs | The command is interactive and needs a TTY. Ask the user to run it in their terminal; do not add `-y` yourself. |
| `insufficient funds` or empty BIP balance | Top up the wallet with BIP for the amount plus fee before retrying. |
| `sender is not owner or control address` | The configured wallet cannot manage this candidate; use the candidate's `ownerAddress` or `controlAddress` wallet. |
| API error but exit code is 0 | Some API subcommands print the error and return normally. Inspect the output, not only the exit code. |

## Output style

- For scripts and precise answers, prefer `--pretty false` plus `--patch`.
- For human-readable summaries, use the default pretty output and quote only the
  fields that matter.
- Do not dump entire API responses unless the user asks.
- When reporting amounts, include the symbol and say whether the value is BIP or
  raw PIP.

## References

- `references/commands.md` - command tree, options, arguments, output fields.
- `references/recipes.md` - JMESPath examples, shell pipelines, transaction
  checklists.
- Project README: https://github.com/counters/minter-cli
