---
headerDepth: 4
---

# BaseYieldAdapter

**BaseYieldAdapter**

Abstract upgradeable base contract for Dexalot yield adapters under the Keeper-Driven Vault Buffer model.

**Dev notes:** \
Manages role-based access control, stateless principal accounting, keeper-driven target-ratio
rebalancing, admin principal dust reconciliation, and harvesting accrued protocol yield into
`PortfolioMain.bridgeFeeCollected`.

Keeper-Driven Vault Buffer architecture:
- User deposits stay idle in `PortfolioMain` and never supply into lending pools directly; only
`KEEPER_ROLE` / `DEFAULT_ADMIN_ROLE` supplies or unwinds toward `yieldStakeBps` via `rebalanceYield`,
eliminating user-triggered supply rounding-griefing vectors and lending-pool gas overhead on deposits.
- DESIGN CHOICE (FIFO Idle-First Withdrawal Waterfall): User withdrawals consume `PortfolioMain`
idle reserves first (`_quantity <= idle` makes zero adapter calls) and invoke `onWithdraw` strictly
for any mandatory `shortfall = _quantity - idle` with full available gas (no synchronous impaired-pool
pro-rata, `try/catch`, or `reserveGas` cushions). Idle buffer depletion during external market
illiquidity is accepted by design in exchange for deterministic cross-chain withdrawal execution;
idle replenishment and shared-pool liquidity rescues are executed asynchronously by `KEEPER_ROLE`
(`rebalanceYield`) and `DEFAULT_ADMIN_ROLE` (`withdrawPrincipalToPortfolio`).
- Stateless per-operation rounding tolerances (`_maxRoundingDust`) bound lending-pool share/index
truncation without cross-epoch debt counters, paired with `DEFAULT_ADMIN_ROLE` `reconcilePrincipal`.

Multi-chain native vs. wrapped asset architecture:
- Supports both native gas tokens (`address(0)`) and standard ERC-20 tokens so child adapters
can match the native/wrapped model of their host chain's `PortfolioMain`:
1. Avalanche C-Chain (`AvalancheYieldAdapter`): `PortfolioMain` allows raw native AVAX deposits
(`nativeDepositsRestricted == false`) and BENQI's `qiAVAX` market operates directly on
native AVAX, avoiding unnecessary wrap/unwrap overhead on every stake and unstake
(while optional Aave V3 and Aave V4 native routing auto-wraps via `WAVAX`).
2. Ethereum, Arbitrum One, Base, BNB Chain, Monad (`AaveYieldAdapter`): `PortfolioMain` restricts
raw native ETH deposits (`nativeDepositsRestricted == true`), wrapping incoming ETH into `WETH`
upon deposit and unwrapping on withdrawal only when `Options.UNWRAP` is requested. Accordingly,
these adapters operate exclusively on ERC-20 tokens (`WETH`, `USDT`, `USDC`, etc.).

Cross-chain design choices (shared symbols & settlement windows):
- FIFO idle-first withdrawals & shared-symbol multi-chain fungibility (e.g., `USDC`, `USDT`):
`PortfolioSub` maintains a unified fungible L1 ledger across all host chains, while each host chain's
`PortfolioMain` + yield adapter stakes into an independent local lending venue using a 1:1 custody
FIFO idle-first waterfall (`_ensureLiquidity`). Neither single-chain withdrawals nor cross-chain
withdrawals apply synchronous pro-rata haircuts or opportunistic pool pulls during market impairment:
early withdrawals within liquid host backing (`idle + poolLiquidity`) settle 1:1 (consuming `idle`
first, then `shortfall` from the pool), and withdrawals whose `shortfall` exceeds `poolLiquidity`
revert cleanly so bridge payloads remain retriable. Enforcing synchronous haircuts or opportunistic
pool redemptions inside cross-chain bridge callbacks would break 1:1 fungibility and introduce
relayer gas-starvation / flash-loan timing surfaces. Impairment tail risk is instead managed
operationally via conservative per-chain `yieldStakeBps`, automated keeper `rebalanceYield` /
admin `withdrawPrincipalToPortfolio` rescues, and L1 `DelayedTransfers` / `AuctionMode` / pause controls.
- In-flight cross-chain deposits: `rebalanceYield` intentionally does NOT track or exclude unsettled
outbound `DEPOSIT` messages (e.g., via a reverse `DEPOSIT_ACK` / `pendingOutboundDeposits` ledger)
to avoid cross-chain ack messaging overhead, liveness risks, and stuck-quota drift if an ack is delayed
or fails. The brief settlement-window exposure is bounded by the same operational controls above.

## Variables

### Public

| Name | Type |
| --- | --- |
| BPS_DENOMINATOR | uint256 |
| KEEPER_ROLE | bytes32 |
| portfolioMain | address |
| principalStaked | mapping(address &#x3D;&gt; uint256) |
| totalYieldWithdrawn | mapping(address &#x3D;&gt; uint256) |

### Private

| Name | Type |
| --- | --- |
| __gap | uint256[50] |

## Events

### PortfolioMainUpdated

Emitted when the linked `portfolioMain` address is updated

```solidity:no-line-numbers
event PortfolioMainUpdated(address oldPortfolioMain, address newPortfolioMain)
```

### MarketUpdated

Emitted when an underlying asset's yield market is configured, migrated, or disabled

```solidity:no-line-numbers
event MarketUpdated(address underlyingToken, address yieldToken)
```

### Rebalanced

Emitted after `rebalanceYield`, `withdrawPrincipalToPortfolio`, or `reconcilePrincipal` updates `principalStaked`

```solidity:no-line-numbers
event Rebalanced(bytes32 symbol, address token, uint256 newPrincipalStaked)
```

### YieldHarvested

Emitted when accrued yield is harvested and credited to `PortfolioMain.bridgeFeeCollected`

```solidity:no-line-numbers
event YieldHarvested(bytes32 symbol, address token, uint256 yieldAmount, uint256 cumulativeYield)
```

### Supplied

Emitted when underlying principal is supplied to the external lending protocol

```solidity:no-line-numbers
event Supplied(address token, uint256 amount)
```

### Withdrawn

Emitted when underlying funds are withdrawn from the external lending protocol

```solidity:no-line-numbers
event Withdrawn(address token, uint256 amount)
```

### RewardsControllerUpdated

Emitted when the external rewards controller / comptroller address is updated

```solidity:no-line-numbers
event RewardsControllerUpdated(address newRewardsController)
```

### RewardsClaimedAndSwept

Emitted when liquidity mining rewards or unsolicited tokens are swept to `_recipient`

```solidity:no-line-numbers
event RewardsClaimedAndSwept(address rewardToken, address recipient, uint256 amount)
```

### PrincipalReconciled

Emitted when `DEFAULT_ADMIN_ROLE` reconciles `principalStaked` down to actual underlying balance

```solidity:no-line-numbers
event PrincipalReconciled(address token, uint256 oldPrincipal, uint256 newPrincipal)
```

## Modifiers

#### onlyPortfolioMain

Restricts function execution strictly to the configured `portfolioMain` contract

```solidity:no-line-numbers
modifier onlyPortfolioMain()
```

#### onlyAdmin

Restricts function execution to accounts holding `DEFAULT_ADMIN_ROLE`

```solidity:no-line-numbers
modifier onlyAdmin()
```

#### onlyAdminOrKeeper

Restricts function execution to accounts holding `DEFAULT_ADMIN_ROLE` or `KEEPER_ROLE`

```solidity:no-line-numbers
modifier onlyAdminOrKeeper()
```

## Methods

### Public

#### revokeRole

Revokes `_role` from `_address`

**Dev notes:** \
Only callable by `DEFAULT_ADMIN_ROLE`. Reverts on `address(0)`.

```solidity:no-line-numbers
function revokeRole(bytes32 _role, address _address) public
```

##### Arguments

| Name | Type | Description |
| ---- | ---- | ----------- |
| _role | bytes32 | Role identifier to revoke |
| _address | address | Account to revoke the role from |

#### getAccruedYield

Returns the interest accrued above `principalStaked` for `_token` at the current block

**Dev notes:** \
Non-view because BENQI's `balanceOfUnderlying` accrues interest on-chain;
off-chain callers can use `callStatic.getAccruedYield(_token)` for a zero-gas read.

```solidity:no-line-numbers
function getAccruedYield(address _token) public returns (uint256)
```

##### Arguments

| Name | Type | Description |
| ---- | ---- | ----------- |
| _token | address | Underlying ERC-20 address, or `address(0)` for native gas token |

##### Return values

| Name | Type | Description |
| ---- | ---- | ----------- |
| [0] | uint256 | uint256 Accrued yield in underlying token decimals (0 if none) |

#### supportsNative

Whether this adapter natively stakes `address(0)` without wrapping

**Dev notes:** \
False by default (ERC-20-only adapters like `AaveYieldAdapter`).
Override to `true` in native-capable adapters (`AvalancheYieldAdapter`).

```solidity:no-line-numbers
function supportsNative() public view virtual returns (bool)
```

##### Return values

| Name | Type | Description |
| ---- | ---- | ----------- |
| [0] | bool | bool True if native gas token staking is supported directly |

#### getAvailableLiquidity

Returns the unborrowed liquid cash currently available in the underlying lending market

```solidity:no-line-numbers
function getAvailableLiquidity(address _token) public view virtual returns (uint256)
```

##### Arguments

| Name | Type | Description |
| ---- | ---- | ----------- |
| _token | address | Underlying asset address (`address(0)` for native gas token) |

##### Return values

| Name | Type | Description |
| ---- | ---- | ----------- |
| [0] | uint256 | uint256 Available liquid underlying tokens in the lending market |

#### isTokenSupported

Returns whether `_token` has a configured yield market in this adapter

```solidity:no-line-numbers
function isTokenSupported(address _token) public view virtual returns (bool)
```

##### Arguments

| Name | Type | Description |
| ---- | ---- | ----------- |
| _token | address | Underlying asset address (`address(0)` for native gas token) |

##### Return values

| Name | Type | Description |
| ---- | ---- | ----------- |
| [0] | bool | bool True if `_token` is supported by this adapter |

#### getTotalUnderlying

Returns the total underlying balance (principal + accrued interest) held by this adapter

**Dev notes:** \
Non-view because lending protocols such as BENQI accrue interest inside `balanceOfUnderlying`

```solidity:no-line-numbers
function getTotalUnderlying(address _token) public virtual returns (uint256)
```

##### Arguments

| Name | Type | Description |
| ---- | ---- | ----------- |
| _token | address | Underlying asset address (`address(0)` for native gas token) |

##### Return values

| Name | Type | Description |
| ---- | ---- | ----------- |
| [0] | uint256 | uint256 Total underlying position in underlying token decimals |

### External

#### receive

Allows receiving native tokens when redeeming from native yield markets (e.g., BENQI `qiAVAX`)

```solidity:no-line-numbers
receive() external payable
```

#### pause

Pauses rebalancing and yield harvesting operations

**Dev notes:** \
OPERATIONAL RUNBOOK — Emergency Market Incident Sequence:
1. Call `PortfolioMain.setYieldStakeBps(symbol, 0)` first to revoke ERC-20 allowance from
`PortfolioMain` and set target stake to `0`.
2. Call `pause()` to halt `rebalanceYield` and `harvestYield` while keeping user shortfall
redemptions (`onWithdraw`), incremental admin rescues (`withdrawPrincipalToPortfolio`),
`reconcilePrincipal`, and `sweepToken` operational.
3. Call `withdrawPrincipalToPortfolio(token)` (repeatable as borrower liquidity returns)
until `principalStaked[token] == 0`.

```solidity:no-line-numbers
function pause() external
```

#### unpause

Unpauses adapter operations

```solidity:no-line-numbers
function unpause() external
```

#### getAccruedYieldBySymbol

Returns the interest accrued above `principalStaked` for a PortfolioMain `_symbol`

**Dev notes:** \
Resolves `_symbol` via `_resolveTokenDetails(_symbol).tokenAddress`
and delegates to `getAccruedYield`. Off-chain callers can use `callStatic` for a zero-gas read.

```solidity:no-line-numbers
function getAccruedYieldBySymbol(bytes32 _symbol) external returns (uint256)
```

##### Arguments

| Name | Type | Description |
| ---- | ---- | ----------- |
| _symbol | bytes32 | Symbol of the token in PortfolioMain (e.g., `AVAX`, `WETH`, `USDT`, `USDt`) |

##### Return values

| Name | Type | Description |
| ---- | ---- | ----------- |
| [0] | uint256 | uint256 Accrued yield in underlying token decimals (0 if none) |

#### setPortfolioMain

Updates the linked PortfolioMain address

**Dev notes:** \
Only callable by `DEFAULT_ADMIN_ROLE`.
OPERATIONAL RUNBOOK: Never re-point `portfolioMain` to a different vault while
`hasStakedPrincipal() == true`. Always harvest accrued yield (`harvestYield`) and unwind all
staked principal (`withdrawPrincipalToPortfolio`) to the original `PortfolioMain` before
re-linking this adapter, otherwise existing staked principal becomes withdrawable by the new vault.

```solidity:no-line-numbers
function setPortfolioMain(address _portfolioMain) external
```

##### Arguments

| Name | Type | Description |
| ---- | ---- | ----------- |
| _portfolioMain | address | New PortfolioMain contract address |

#### onWithdraw

Withdraws principal from the external yield protocol back to PortfolioMain
to cover a user withdrawal shortfall

**Dev notes:** \
Only callable by PortfolioMain (allowed even while paused so user withdrawals never stall).
Reconciles `principalStaked[_token]` via `_recordPrincipalWithdrawn`.

```solidity:no-line-numbers
function onWithdraw(address _token, uint256 _amount) external virtual returns (uint256 withdrawn)
```

##### Arguments

| Name | Type | Description |
| ---- | ---- | ----------- |
| _token | address | Underlying ERC-20 address, or `address(0)` for native gas token |
| _amount | uint256 | Requested underlying shortfall amount to withdraw |

##### Return values

| Name | Type | Description |
| ---- | ---- | ----------- |
| withdrawn | uint256 | Actual underlying amount returned to PortfolioMain |

#### rebalanceYield

Rebalances staked principal between PortfolioMain and the underlying yield protocol
to align with the target `yieldStakeBps` configured in PortfolioMain

**Dev notes:** \
Excludes `bridgeFeeCollected` from idle user funds so collected bridge fees and harvested
yield are never staked.
- If native deposits are restricted on `PortfolioMain`, forces `effectiveStakeBps = 0` so any
previously staked native funds can still be unwound safely.
- If `PortfolioMain` is paused, skips upward staking (`toStake = 0`) while still permitting
downward unwinding back to `PortfolioMain`.
- Caps downward unwinding at `getAvailableLiquidity(tokenAddr)` so partial pool illiquidity
unwinds all currently liquid cash without reverting.
- DESIGN CHOICE (In-Flight Cross-Chain Deposits): Intentionally does NOT track or exclude
unsettled outbound `DEPOSIT` messages (e.g., via a reverse `DEPOSIT_ACK` / `pendingOutboundDeposits`
ledger). Adding a reverse cross-chain acknowledgment loop across host chains and Dexalot L1
introduces extra messaging gas, liveness risk, and stuck-quota drift if an ack is delayed or fails.
The low-likelihood tail risk of a permanent lending loss occurring during the brief deposit
settlement window is managed operationally via conservative `yieldStakeBps`, periodic keeper
rebalancing, `AuctionMode`, `DelayedTransfers` / epoch withdrawal caps, and emergency pauses.
Callable by `DEFAULT_ADMIN_ROLE` or `KEEPER_ROLE` when not paused.

KEEPER RUNBOOK: Off-chain keepers should simulate `rebalanceYield` via `eth_call` (and check
that `newPrincipalStaked` changes meaningfully) before broadcasting on-chain, because already-at-target
vaults, paused upward rebalances, and zero-liquidity downward unwinds succeed as no-ops (`Rebalanced`
emitted with unchanged `principalStaked`).

```solidity:no-line-numbers
function rebalanceYield(bytes32 _symbol) external
```

##### Arguments

| Name | Type | Description |
| ---- | ---- | ----------- |
| _symbol | bytes32 | Symbol of the token to rebalance |

#### harvestYield

Harvests accrued yield above `principalStaked` (retaining a 1-wei rounding cushion and
capped by `getAvailableLiquidity`) and credits it to `PortfolioMain.bridgeFeeCollected`

**Dev notes:** \
No `l1Decimals` truncation is needed because harvested yield stays on the host chain
and is later withdrawn by admin via `collectBridgeFees`.
Increments `totalYieldWithdrawn[tokenAddr]` with cumulative harvested interest.

DESIGN CHOICE (Protocol-Owned Yield & 1-Wei Cushion):
- Accrued lending interest is protocol-owned revenue credited to `bridgeFeeCollected` rather
than distributed to depositors, keeping L1 user balances 1:1 backed by `userIdle + principalStaked`
without cross-chain rebase/index accounting.
- Intentionally retains a 1-wei cushion above `principalStaked` (and enforces a post-withdraw
`getTotalUnderlying >= principal` check) so rebasing/rayMul/share-burn rounding never dips
into user principal.

OPERATIONAL & KEEPER RUNBOOK:
- Off-chain keepers should simulate `harvestYield` via `eth_call` before broadcasting; it reverts
with `NoYieldAvailable` when `totalUnderlying <= principalStaked + 1`, when market liquidity is `0`,
or when protocol share-burn ceil rounding would reduce remaining underlying below `principalStaked`.
- Adapter Detachment / Token Delisting Order: ALWAYS execute `harvestYield(_symbol)` while this
adapter is still active on `PortfolioMain` (`yieldAdapter() == address(this)`), the symbol is still
listed on `PortfolioMain`, and the market route is still enabled; detaching the adapter, removing
the token, or disabling the route first blocks `harvestYield` from redeeming residual yield.

```solidity:no-line-numbers
function harvestYield(bytes32 _symbol) external
```

##### Arguments

| Name | Type | Description |
| ---- | ---- | ----------- |
| _symbol | bytes32 | Symbol of the token whose yield should be harvested |

#### reconcilePrincipal

Admin accounting escape hatch to sync `principalStaked[_token]` down to actual
`getTotalUnderlying(_token)` (or `0` unconditionally if `principalStaked[_token] <= _maxRoundingDust(_token)`,
even if receipt-token donations inflated `getTotalUnderlying(_token)`)

**Dev notes:** \
Only callable by `DEFAULT_ADMIN_ROLE` (allowed while paused). Replaces stateful cross-epoch
dust/recovery tracking with an explicit governance control to avoid multi-step share-burn rounding.

OPERATIONAL RUNBOOK:
- WHEN TO CALL: Only (1) to clear sub-share rounding dust (`<= _maxRoundingDust(_token)`) blocking
market disablement or adapter replacement, or (2) after a permanent, finalized external lending
protocol loss / bad-debt write-off where no further on-chain position recovery will occur.
- DO NOT CALL during transient pool illiquidity, market pauses, or active exploit/bad-debt recovery
proceedings. Because `harvestYield` treats `getTotalUnderlying - principalStaked` as yield
credited to `bridgeFeeCollected` (excluded from user idle backing), writing down `principalStaked`
prematurely before an external recovery completes would classify later recovered principal as
protocol fees unless manually redeposited into `PortfolioMain` idle by the admin.

```solidity:no-line-numbers
function reconcilePrincipal(address _token) external
```

##### Arguments

| Name | Type | Description |
| ---- | ---- | ----------- |
| _token | address | Underlying asset address (`address(0)` for native gas token) |

#### sweepToken

Sweeps unsolicited ERC-20 tokens (third-party airdrops or accidental direct transfers)
held directly by the adapter to `_recipient`

**Dev notes:** \
Blocks sweeping protocol share tokens (`aToken` / `qiToken`) so staked principal can
never be touched. Because all adapter rebalance/withdrawal/harvest paths are `nonReentrant`
and leave 0 idle underlying in the adapter upon completion, any raw underlying ERC-20
balance sitting in the adapter at rest is guaranteed to be unsolicited dust/airdrops.

```solidity:no-line-numbers
function sweepToken(address _token, address _recipient) external
```

##### Arguments

| Name | Type | Description |
| ---- | ---- | ----------- |
| _token | address | ERC-20 token address to sweep |
| _recipient | address | Destination address receiving the swept tokens |

#### hasStakedPrincipal

Returns true if any token registered in `PortfolioMain` still has non-zero `principalStaked`

**Dev notes:** \
Purely reads `principalStaked` without calling external lending protocols so receipt-token
donations or malfunctioning markets can never block `PortfolioMain.setYieldAdapter`.
Admin should harvest any accrued yield before replacing the adapter.

```solidity:no-line-numbers
function hasStakedPrincipal() external view returns (bool)
```

##### Return values

| Name | Type | Description |
| ---- | ---- | ----------- |
| [0] | bool | bool True if any registered asset has staked principal remaining |

#### withdrawPrincipalToPortfolio

Redeems up to `min(principalStaked[_token], getAvailableLiquidity(_token))` back to `PortfolioMain`

**Dev notes:** \
Only callable by `DEFAULT_ADMIN_ROLE` (allowed while paused so admin can incrementally rescue
available liquidity during partial market illiquidity without unpausing `rebalanceYield`).
Returns `0` without reverting when `principalStaked == 0` or `getAvailableLiquidity(_token) == 0`
(e.g., 100% utilization or paused external reserve). Clears any sub-share rounding residual
within `_maxRoundingDust(_token)` once unwound so market disablement and adapter replacement
are never blocked.

OPERATIONAL RUNBOOK — Disabling / Migrating a Market or Replacing the Adapter:
1. Call `PortfolioMain.setYieldStakeBps(_symbol, 0)` so idle funds are not re-staked.
2. Call `harvestYield(_symbol)` (while unpaused and still active on `PortfolioMain`) OR call it
immediately after `withdrawPrincipalToPortfolio(_token)` and BEFORE disabling/re-routing the
market or calling `PortfolioMain.setYieldAdapter(...)`, so accrued yield is never stranded.
3. Call `withdrawPrincipalToPortfolio(_token)` (repeating if partially illiquid) until
`principalStaked[_token] == 0`.
4. Disable/re-point the market route or swap `PortfolioMain.setYieldAdapter(newAdapter)`.

```solidity:no-line-numbers
function withdrawPrincipalToPortfolio(address _token) external returns (uint256 withdrawn)
```

##### Arguments

| Name | Type | Description |
| ---- | ---- | ----------- |
| _token | address | Underlying asset address (`address(0)` for native gas token) |

##### Return values

| Name | Type | Description |
| ---- | ---- | ----------- |
| withdrawn | uint256 | Actual underlying amount redeemed and returned to `PortfolioMain` |

### Internal

#### constructor

```solidity:no-line-numbers
constructor() internal
```

#### __BaseYieldAdapter_init

Initializes shared adapter state, access roles, and linked PortfolioMain

```solidity:no-line-numbers
function __BaseYieldAdapter_init(address _portfolioMain) internal
```

##### Arguments

| Name | Type | Description |
| ---- | ---- | ----------- |
| _portfolioMain | address | Address of PortfolioMain |

#### _maxRoundingDust

Returns the unified maximum rounding dust tolerance for `_token` based on its decimals

```solidity:no-line-numbers
function _maxRoundingDust(address _token) internal view returns (uint256)
```

##### Arguments

| Name | Type | Description |
| ---- | ---- | ----------- |
| _token | address | Underlying ERC-20 address, or `address(0)` for native gas token (18 decimals) |

##### Return values

| Name | Type | Description |
| ---- | ---- | ----------- |
| [0] | uint256 | uint256 Maximum tolerated rounding dust in underlying token base units |

#### _resolveTokenDetails

Resolves `TokenDetails` for `_symbol` from `portfolioMain` and reverts if unlisted

```solidity:no-line-numbers
function _resolveTokenDetails(bytes32 _symbol) internal view returns (struct IPortfolio.TokenDetails details)
```

##### Arguments

| Name | Type | Description |
| ---- | ---- | ----------- |
| _symbol | bytes32 | Symbol of the token in PortfolioMain |

##### Return values

| Name | Type | Description |
| ---- | ---- | ----------- |
| details | struct IPortfolio.TokenDetails | Token metadata struct from PortfolioMain |

#### _recordPrincipalWithdrawn

Reconciles `principalStaked[_token]` after a redemption returns `_withdrawn`

**Dev notes:** \
Resets `principalStaked[_token]` to 0 if the entire tracked principal was redeemed or if the
underlying lending position is empty (`remainingUnderlying == 0`). Clamps protocol scaled-balance
or share rounding drift within `_maxRoundingDust(_token)` down to `remainingUnderlying` so
partial withdrawals never leave `principalStaked` above actual underlying due to sub-cent dust,
while leaving any larger discrepancy unmasked for admin inspection / `reconcilePrincipal`.

```solidity:no-line-numbers
function _recordPrincipalWithdrawn(address _token, uint256 _withdrawn, uint256 _currentPrincipal) internal
```

##### Arguments

| Name | Type | Description |
| ---- | ---- | ----------- |
| _token | address | Underlying asset address (`address(0)` for native gas token) |
| _withdrawn | uint256 | Actual underlying amount returned by `_withdraw` |
| _currentPrincipal | uint256 | Cached pre-withdrawal `principalStaked[_token]` value |

#### _recordPrincipalSupplied

Statelessly verifies a protocol supply crediting `_credited` underlying units, reconciles
sub-dust mint truncation on `principalStaked[_token]`, and emits `Supplied`

**Dev notes:** \
Only reachable from `rebalanceYield` (`onlyAdminOrKeeper`), so external users can never
trigger or grief supply rounding truncation. Reverts with `MintFailed(0)` if `_credited == 0`
or `MintFailed(loss)` if single-supply truncation exceeds `_maxRoundingDust(_token)`.

```solidity:no-line-numbers
function _recordPrincipalSupplied(address _token, uint256 _amount, uint256 _credited) internal
```

##### Arguments

| Name | Type | Description |
| ---- | ---- | ----------- |
| _token | address | Underlying asset address (`address(0)` for native gas token) |
| _amount | uint256 | Nominal underlying amount supplied |
| _credited | uint256 | Actual underlying position increase (`postUnderlying - preUnderlying`) |

#### _checkPortfolioMain

**Dev notes:** \
Shared modifier guard reverting with `UnauthorizedCaller` unless `msg.sender == portfolioMain`

```solidity:no-line-numbers
function _checkPortfolioMain() internal view
```

#### _checkAdminOrKeeper

**Dev notes:** \
Shared modifier guard reverting unless `msg.sender` holds `DEFAULT_ADMIN_ROLE` or `KEEPER_ROLE`

```solidity:no-line-numbers
function _checkAdminOrKeeper() internal view
```

#### _revertInvalidMarket

**Dev notes:** \
Shared revert helper for `YieldErrors.InvalidMarketConfiguration()` to deduplicate bytecode across adapters

```solidity:no-line-numbers
function _revertInvalidMarket() internal pure
```

#### _forceApprove

**Dev notes:** \
Shared `SafeERC20.forceApprove` wrapper to avoid inlining SafeERC20 approval bytecode at every call site

```solidity:no-line-numbers
function _forceApprove(address _token, address _spender, uint256 _amount) internal
```

##### Arguments

| Name | Type | Description |
| ---- | ---- | ----------- |
| _token | address | ERC-20 token address |
| _spender | address | Spender address receiving allowance |
| _amount | uint256 | Exact allowance amount to set |

#### _safeTransfer

**Dev notes:** \
Shared `SafeERC20.safeTransfer` wrapper to avoid inlining SafeERC20 transfer bytecode at every call site

```solidity:no-line-numbers
function _safeTransfer(address _token, address _to, uint256 _amount) internal
```

##### Arguments

| Name | Type | Description |
| ---- | ---- | ----------- |
| _token | address | ERC-20 token address |
| _to | address | Recipient address |
| _amount | uint256 | Amount of tokens to transfer |

#### _sendNative

Transfers native gas tokens safely using a low-level call

```solidity:no-line-numbers
function _sendNative(address _to, uint256 _amount) internal
```

##### Arguments

| Name | Type | Description |
| ---- | ---- | ----------- |
| _to | address | Recipient address |
| _amount | uint256 | Amount of native tokens to send |

#### _getBalance

Returns this adapter's balance of `_token` (`address(0)` for native gas token)

```solidity:no-line-numbers
function _getBalance(address _token) internal view returns (uint256)
```

##### Arguments

| Name | Type | Description |
| ---- | ---- | ----------- |
| _token | address | Underlying ERC-20 address, or `address(0)` for native gas token |

##### Return values

| Name | Type | Description |
| ---- | ---- | ----------- |
| [0] | uint256 | uint256 Token balance held by this adapter |

#### _getBalance

Returns `_account`'s balance of `_token` (`address(0)` for native gas token)

```solidity:no-line-numbers
function _getBalance(address _token, address _account) internal view returns (uint256)
```

##### Arguments

| Name | Type | Description |
| ---- | ---- | ----------- |
| _token | address | Underlying ERC-20 address, or `address(0)` for native gas token |
| _account | address | Account whose balance is queried |

##### Return values

| Name | Type | Description |
| ---- | ---- | ----------- |
| [0] | uint256 | uint256 Token balance held by `_account` |

#### _supply

Supplies `_amount` of `_token` into the underlying yield protocol

```solidity:no-line-numbers
function _supply(address _token, uint256 _amount) internal virtual
```

##### Arguments

| Name | Type | Description |
| ---- | ---- | ----------- |
| _token | address | Underlying ERC-20 address, or `address(0)` for native gas token |
| _amount | uint256 | Amount to supply |

#### _withdraw

Withdraws `_amount` of `_token` from the underlying yield protocol to `_recipient`

```solidity:no-line-numbers
function _withdraw(address _token, uint256 _amount, address _recipient) internal virtual returns (uint256)
```

##### Arguments

| Name | Type | Description |
| ---- | ---- | ----------- |
| _token | address | Underlying ERC-20 address, or `address(0)` for native gas token |
| _amount | uint256 | Amount to withdraw |
| _recipient | address | Address receiving the redeemed funds |

##### Return values

| Name | Type | Description |
| ---- | ---- | ----------- |
| [0] | uint256 | uint256 Actual underlying amount withdrawn |

#### _isProtocolShare

Whether the given token is a protocol receipt/share token (e.g., `aToken` or `qiToken`)
representing staked user principal

**Dev notes:** \
Overridden in subclasses so `sweepToken` cannot extract staked principal shares

```solidity:no-line-numbers
function _isProtocolShare(address) internal view virtual returns (bool)
```

##### Return values

| Name | Type | Description |
| ---- | ---- | ----------- |
| [0] | bool | bool True if the token is a protected protocol share token |

