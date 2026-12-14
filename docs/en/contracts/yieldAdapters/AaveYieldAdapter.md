---
headerDepth: 4
---

# AaveYieldAdapter

**AaveYieldAdapter**

Unified per-token yield router integrating Dexalot PortfolioMain with both Aave V3 (`Pool` / `aToken`)
and Aave V4 (`Spoke` / `Hub`) markets on EVM chains (e.g., Ethereum, Arbitrum One, Base, BNB Chain, Monad).

**Dev notes:** \
Allows admins to route each ERC-20 token independently to whichever Aave version has deeper liquidity,
and can be deployed on chains where only Aave V3 (or only Aave V4) currently exists by passing `address(0)`
for the unconfigured protocol during `initialize` and enabling it later without upgrading the proxy.

Design rationale — ERC-20 only on non-Avalanche chains (no `WrappedTokenGatewayV3`), extensible by `AvalancheYieldAdapter`:
- On chains with `nativeDepositsRestricted == true` (Arbitrum One, Base, etc.), incoming native ETH deposits
are wrapped into `WETH` inside `PortfolioMain.depositNative`, held as ERC-20 `WETH`, and unwrapped only upon
withdrawal when `Options.UNWRAP` is requested. `AaveYieldAdapter` interacts directly with `IAaveV3Pool` /
`IAaveV4Spoke` for `WETH` and all other ERC-20 reserves (`USDC`, `USDT`, etc.), avoiding the complexity and
extra approval hops of Aave's `WrappedTokenGatewayV3` (`_resolveAaveAsset` rejects `address(0)`).
- In Aave V3, positions are represented by rebasing ERC-20 `aToken` contracts (`isAToken` blocks `sweepToken`).
In Aave V4, positions are non-tokenized (tracked inside the `Spoke` by `(reserveId, user)`) and liquidity sits
centrally in each reserve's `Hub`.
- `AvalancheYieldAdapter` inherits directly from `AaveYieldAdapter`, overriding `_resolveAaveAsset` to map
native `AVAX` (`address(0)`) to `WAVAX` and adding `Venue.BENQI` support on top of Aave V3 and Aave V4.

Canonical Aave V3 `PoolAddressesProvider` Reference Addresses:
- Avalanche C-Chain (43114): 0xa97684ead0e402dC232d5A977953DF7ECBaB3CDb
- Arbitrum One (42161):      0xa97684ead0e402dC232d5A977953DF7ECBaB3CDb
- Base (8453):               0xe20fCBdBfFC4Dd138cE8b2E6FBb6CB49777ad64D
- BNB Chain (56):            0xff75B6da14FfbbfD355Daf7a2731456b3562Ba6D

## Struct Types

### RouteConfig

Per-token yield routing configuration

```solidity
struct RouteConfig {
  enum AaveYieldAdapter.Venue venue;
  address target;
  uint256 reserveId;
}
```

## Enum Types

### Venue

Supported external lending venues (`BENQI` is used only by `AvalancheYieldAdapter`)

```solidity
enum Venue {
  NONE,
  AAVE_V3,
  AAVE_V4,
  BENQI
}
```

## Variables

### Public

| Name | Type |
| --- | --- |
| VERSION | bytes32 |
| addressesProvider | contract IPoolAddressesProvider |
| aavePool | contract IAaveV3Pool |
| defaultAaveV4Spoke | contract IAaveV4Spoke |
| isAToken | mapping(address &#x3D;&gt; bool) |
| rewardsController | contract IAaveRewardsController |
| supportedATokens | address[] |
| tokenRoutes | mapping(address &#x3D;&gt; struct AaveYieldAdapter.RouteConfig) |

### Private

| Name | Type |
| --- | --- |
| __gap | uint256[50] |

## Events

### TokenRouteUpdated

Emitted when a token's yield venue, target contract, or Aave V4 reserveId is updated or disabled

```solidity:no-line-numbers
event TokenRouteUpdated(address underlyingToken, enum AaveYieldAdapter.Venue venue, address target, uint256 reserveId)
```

### AaveV3ProviderUpdated

Emitted when the Aave V3 PoolAddressesProvider and resolved Pool are updated

```solidity:no-line-numbers
event AaveV3ProviderUpdated(address provider, address pool)
```

### DefaultAaveV4SpokeUpdated

Emitted when the default Aave V4 Spoke address is updated

```solidity:no-line-numbers
event DefaultAaveV4SpokeUpdated(address newDefaultSpoke)
```

## Methods

### Public

#### isTokenSupported

Checks whether a yield route (`AAVE_V3` or `AAVE_V4`, or `BENQI` on subclasses) is configured for `_token`

```solidity:no-line-numbers
function isTokenSupported(address _token) public view virtual returns (bool)
```

##### Arguments

| Name | Type | Description |
| ---- | ---- | ----------- |
| _token | address | Underlying ERC-20 address (or `address(0)` on native-capable subclasses) |

##### Return values

| Name | Type | Description |
| ---- | ---- | ----------- |
| [0] | bool | bool True if `_token` has an active route |

#### getTotalUnderlying

Returns this adapter's total underlying balance (principal + accrued interest) for `_token`

**Dev notes:** \
Returns current rebasing `aToken` balance for `Venue.AAVE_V3` or `Spoke.getUserSuppliedAssets`
for `Venue.AAVE_V4` (0 if unconfigured).

```solidity:no-line-numbers
function getTotalUnderlying(address _token) public virtual returns (uint256)
```

##### Arguments

| Name | Type | Description |
| ---- | ---- | ----------- |
| _token | address | Underlying ERC-20 address (or `address(0)` on native-capable subclasses) |

##### Return values

| Name | Type | Description |
| ---- | ---- | ----------- |
| [0] | uint256 | uint256 Total underlying position in underlying token decimals (0 if unsupported) |

#### getAvailableLiquidity

Returns the unborrowed liquid cash currently available in the configured market for `_token`

**Dev notes:** \
Returns 0 if the token is unconfigured or if the configured Aave V3 reserve / Aave V4 Spoke reserve is paused

```solidity:no-line-numbers
function getAvailableLiquidity(address _token) public view virtual returns (uint256)
```

##### Arguments

| Name | Type | Description |
| ---- | ---- | ----------- |
| _token | address | Underlying ERC-20 address (or `address(0)` on native-capable subclasses) |

##### Return values

| Name | Type | Description |
| ---- | ---- | ----------- |
| [0] | uint256 | uint256 Available liquid underlying tokens in the configured venue (0 if unsupported or paused) |

### External

#### initialize

Initializes the AaveYieldAdapter proxy

**Dev notes:** \
Either `_addressesProvider` (Aave V3) or `_defaultAaveV4Spoke` (Aave V4) may be `address(0)`
at deployment if only one Aave version is available on the host chain; the other can be configured
later via `setAaveV3Provider` or `setDefaultAaveV4Spoke` without upgrading the proxy.

```solidity:no-line-numbers
function initialize(address _portfolioMain, address _addressesProvider, address _defaultAaveV4Spoke) external
```

##### Arguments

| Name | Type | Description |
| ---- | ---- | ----------- |
| _portfolioMain | address | Address of PortfolioMain |
| _addressesProvider | address | Optional Aave V3 PoolAddressesProvider (`address(0)` if V3 not used yet) |
| _defaultAaveV4Spoke | address | Optional default Aave V4 Spoke (`address(0)` if V4 not deployed on chain yet) |

#### setAaveV3Provider

Configures or updates the Aave V3 `PoolAddressesProvider` (and resolves `aavePool` & `rewardsController`)

**Dev notes:** \
Only callable by `DEFAULT_ADMIN_ROLE`. Requires `supportedATokens.length == 0` so active Aave V3
routes cannot become desynchronized from `aavePool`.

OPERATIONAL RUNBOOK — Updating `addressesProvider`:
1. For every active `Venue.AAVE_V3` token, set `PortfolioMain.setYieldStakeBps(symbol, 0)`, run
`harvestYield(symbol)`, `claimAndSweepRewards(recipient)`, `withdrawPrincipalToPortfolio(token)`,
and `disableTokenRoute(token)` until `supportedATokens.length == 0`.
2. Call `setAaveV3Provider(newProvider)` and re-enable routes via `setAaveV3Token(token)`.

```solidity:no-line-numbers
function setAaveV3Provider(address _addressesProvider) external
```

##### Arguments

| Name | Type | Description |
| ---- | ---- | ----------- |
| _addressesProvider | address | Address of the Aave V3 PoolAddressesProvider |

#### setRewardsController

Overrides or updates the Aave V3 RewardsController address for claiming liquidity mining incentives

**Dev notes:** \
Only callable by `DEFAULT_ADMIN_ROLE`. Passing `address(0)` disables Aave V3 reward claiming.

```solidity:no-line-numbers
function setRewardsController(address _rewardsController) external
```

##### Arguments

| Name | Type | Description |
| ---- | ---- | ----------- |
| _rewardsController | address | Address of the Aave V3 RewardsController (`address(0)` to disable) |

#### setDefaultAaveV4Spoke

Updates the default Aave V4 Spoke contract used by `setAaveV4Token` and `setAaveV4Market`

**Dev notes:** \
Only callable by `DEFAULT_ADMIN_ROLE`. Reverts on `address(0)`.

OPERATIONAL NOTE: Updating `defaultAaveV4Spoke` does NOT alter already-configured `tokenRoutes[token]`
entries, which store their explicit `spoke` address in `route.target`. To migrate an existing token
to the new `defaultAaveV4Spoke`, first `harvestYield(symbol)`, unwind `principalStaked` to `0` via
`withdrawPrincipalToPortfolio(token)`, and then call `setAaveV4Token(token)`.

```solidity:no-line-numbers
function setDefaultAaveV4Spoke(address _defaultAaveV4Spoke) external
```

##### Arguments

| Name | Type | Description |
| ---- | ---- | ----------- |
| _defaultAaveV4Spoke | address | Address of the default Aave V4 Spoke contract |

#### setAaveV3Token

Routes `_underlyingToken` to Aave V3 by validating the reserve and resolving its `aToken` from `aavePool`

**Dev notes:** \
Only callable by `DEFAULT_ADMIN_ROLE`. Maintains `supportedATokens` and `isAToken` so `claimAndSweepRewards`
can claim incentives across active Aave V3 reserves and `sweepToken` cannot touch staked `aToken` shares.
Reverts on `_underlyingToken == address(0)` on ERC-20-only chains (`nativeDepositsRestricted == true`), or if
switching away from an existing route while `principalStaked[_underlyingToken] != 0`.

OPERATIONAL RUNBOOK — Migrating or Disabling an Active Route:
1. Call `PortfolioMain.setYieldStakeBps(symbol, 0)` so idle funds are not re-staked.
2. Call `harvestYield(symbol)` and `withdrawPrincipalToPortfolio(_underlyingToken)` BEFORE switching
venues so residual yield from the outgoing market (especially non-tokenized Aave V4 Spoke positions)
is credited to `PortfolioMain.bridgeFeeCollected` while the old route is still mapped.
3. If migrating away from BENQI on `AvalancheYieldAdapter`, call `claimAndSweepBenqiRewards` before switching.

```solidity:no-line-numbers
function setAaveV3Token(address _underlyingToken) external
```

##### Arguments

| Name | Type | Description |
| ---- | ---- | ----------- |
| _underlyingToken | address | Underlying ERC-20 address (or `address(0)` for native AVAX on `AvalancheYieldAdapter`) |

#### setAaveV4Market

Routes `_underlyingToken` to an explicit Aave V4 `(_spoke, _reserveId)` market

**Dev notes:** \
Only callable by `DEFAULT_ADMIN_ROLE`. Uses `defaultAaveV4Spoke` if `_spoke == address(0)`.
Validates that the reserve asset matches and is neither paused nor frozen. Switching away from an
existing route requires `principalStaked[_underlyingToken] == 0`.

OPERATIONAL RUNBOOK — Disabling or Migrating to/from an Aave V4 Market:
1. Set `PortfolioMain.setYieldStakeBps(symbol, 0)` so idle funds are not re-staked.
2. Call `harvestYield(symbol)` (and `claimAndSweepRewards` if migrating away from Aave V3) and unwind
principal via `withdrawPrincipalToPortfolio(_underlyingToken)` BEFORE re-pointing `(spoke, reserveId)`—
because Aave V4 positions are non-tokenized inside the Spoke, re-pointing `tokenRoutes[_underlyingToken]`
zeroes `getTotalUnderlying` for the old reserve and strands any unharvested yield unless re-pointed back.
Intentionally gates only on `principalStaked == 0` so external donations or impaired markets cannot
block admin unwinds.

```solidity:no-line-numbers
function setAaveV4Market(address _underlyingToken, address _spoke, uint256 _reserveId) external
```

##### Arguments

| Name | Type | Description |
| ---- | ---- | ----------- |
| _underlyingToken | address | Underlying ERC-20 address (or `address(0)` for native AVAX on `AvalancheYieldAdapter`) |
| _spoke | address | Target Aave V4 Spoke address (`address(0)` to use `defaultAaveV4Spoke`) |
| _reserveId | uint256 | Reserve ID on the target Aave V4 Spoke |

#### setAaveV4Token

Convenience helper to route `_underlyingToken` to `defaultAaveV4Spoke` by looking up its `reserveId`

**Dev notes:** \
Only callable by `DEFAULT_ADMIN_ROLE`. Scans `defaultAaveV4Spoke` for an active, unpaused, unfrozen
reserve matching `_underlyingToken` (or `WAVAX` for `address(0)` on `AvalancheYieldAdapter`). Switching
away from an existing route requires `principalStaked[_underlyingToken] == 0`.

OPERATIONAL RUNBOOK — Disabling or Migrating an Aave V4 Market:
1. Set `PortfolioMain.setYieldStakeBps(symbol, 0)` so idle funds are not re-staked.
2. Call `harvestYield(symbol)` (and `claimAndSweepRewards` if migrating away from Aave V3) and unwind
principal via `withdrawPrincipalToPortfolio(_underlyingToken)` BEFORE switching routes so residual
interest is never stranded in the outgoing reserve.

```solidity:no-line-numbers
function setAaveV4Token(address _underlyingToken) external
```

##### Arguments

| Name | Type | Description |
| ---- | ---- | ----------- |
| _underlyingToken | address | Underlying ERC-20 address (or `address(0)` for native AVAX on `AvalancheYieldAdapter`) |

#### disableTokenRoute

Disables the active yield route for `_underlyingToken` once `principalStaked` is zero

**Dev notes:** \
Only callable by `DEFAULT_ADMIN_ROLE`. Intentionally checks only `principalStaked[_underlyingToken] == 0`
(not external protocol balances) so third-party dust donations or impaired/paused markets can never DoS
route disablement.

OPERATIONAL RUNBOOK — Disabling an Active Route:
1. Call `PortfolioMain.setYieldStakeBps(symbol, 0)` and unwind via `withdrawPrincipalToPortfolio(_underlyingToken)`.
2. Call `harvestYield(symbol)` BEFORE `disableTokenRoute(_underlyingToken)` so residual rebasing `aToken`
interest or non-tokenized Aave V4 Spoke yield is redeemed and credited to `PortfolioMain.bridgeFeeCollected`
while `tokenRoutes[_underlyingToken]` is still mapped.
3. Call `claimAndSweepRewards(recipient)` (for Aave V3, or `claimAndSweepBenqiRewards` for BENQI) BEFORE
`disableTokenRoute` because disabling removes the share token from `supportedATokens[]` / `supportedQiTokens[]`
(unclaimed Aave V3 incentives after removal can still be recovered via `claimReward([oldAToken], ...)`).
4. Warning: Once `isAToken[oldAToken]` / `isQiToken[oldQiToken]` is cleared to `false`, `sweepToken` is no
longer blocked for that receipt token—always harvest yield before disabling.

```solidity:no-line-numbers
function disableTokenRoute(address _underlyingToken) external
```

##### Arguments

| Name | Type | Description |
| ---- | ---- | ----------- |
| _underlyingToken | address | Underlying ERC-20 address (or `address(0)` on native-capable subclasses) |

#### claimAndSweepRewards

Claims all accrued Aave V3 liquidity mining rewards across all supported `aToken` reserves
and sends them directly to `_recipient`

**Dev notes:** \
Aave's `RewardsController.claimAllRewards` transfers all accrued reward tokens (e.g., ARB, OP, AVAX)
directly to `_recipient` without touching `aToken` balances or staked user principal.

```solidity:no-line-numbers
function claimAndSweepRewards(address _recipient) external
```

##### Arguments

| Name | Type | Description |
| ---- | ---- | ----------- |
| _recipient | address | Destination address receiving the claimed rewards |

#### claimReward

Selectively claims a single Aave V3 `_reward` token across specified `_assets` (`aToken` addresses)
and sends it directly to `_recipient`

**Dev notes:** \
Fallback when `claimAndSweepRewards` reverts due to an unrelated reward's `TransferStrategy`
(e.g., temporary underfunding during emissions top-ups) or when claiming residual incentives for an
`aToken` after `disableTokenRoute`. Pass `type(uint256).max` for `_amount` to claim 100% of accrued `_reward`.

```solidity:no-line-numbers
function claimReward(address[] _assets, address _reward, uint256 _amount, address _recipient) external
```

##### Arguments

| Name | Type | Description |
| ---- | ---- | ----------- |
| _assets | address[] | Array of `aToken` addresses to claim rewards from |
| _reward | address | Address of the specific reward token to claim |
| _amount | uint256 | Maximum amount of `_reward` to claim (`type(uint256).max` for all) |
| _recipient | address | Destination address receiving the claimed reward |

### Internal

#### __AaveYieldAdapter_init

Shared internal initializer for `AaveYieldAdapter` and child `AvalancheYieldAdapter`

```solidity:no-line-numbers
function __AaveYieldAdapter_init(address _portfolioMain, address _addressesProvider, address _defaultAaveV4Spoke) internal
```

##### Arguments

| Name | Type | Description |
| ---- | ---- | ----------- |
| _portfolioMain | address | Address of PortfolioMain |
| _addressesProvider | address | Optional Aave V3 PoolAddressesProvider (`address(0)` to skip) |
| _defaultAaveV4Spoke | address | Optional default Aave V4 Spoke (`address(0)` to skip) |

#### _isProtocolShare

Returns whether `_token` is an active Aave V3 `aToken` share contract

**Dev notes:** \
Prevents `BaseYieldAdapter.sweepToken` from extracting staked Aave V3 `aToken` shares.
Overridden in `AvalancheYieldAdapter` to also protect BENQI `qiToken` shares.

```solidity:no-line-numbers
function _isProtocolShare(address _token) internal view virtual returns (bool)
```

##### Arguments

| Name | Type | Description |
| ---- | ---- | ----------- |
| _token | address | Token address to check |

##### Return values

| Name | Type | Description |
| ---- | ---- | ----------- |
| [0] | bool | bool True if `_token` is a tracked protocol share token |

#### _supply

Routes a supply of `_amount` of `_token` to its configured Aave V3 or Aave V4 market

**Dev notes:** \
Prepares the ERC-20 supply asset (auto-wrapping native AVAX on `AvalancheYieldAdapter`), sets exact
allowance via `_forceApprove`, supplies through `AaveV3Logic` or `AaveV4Logic`, and reconciles any
sub-dust mint truncation via `_recordPrincipalSupplied`.

```solidity:no-line-numbers
function _supply(address _token, uint256 _amount) internal virtual
```

##### Arguments

| Name | Type | Description |
| ---- | ---- | ----------- |
| _token | address | Underlying ERC-20 address (or `address(0)` on native-capable subclasses) |
| _amount | uint256 | Amount of underlying asset to supply |

#### _withdraw

Routes a withdrawal of `_amount` of `_token` from its configured Aave V3 or Aave V4 market

**Dev notes:** \
Passes `fallbackCap = principalStaked[_token] + 1` only when `_recipient == portfolioMain` so full
principal exits can safely fall back to `type(uint256).max` on share-burn ceil rounding without sweeping
unharvested yield. Unwraps `WAVAX -> AVAX` via `_deliverAaveProceeds` when `_token == address(0)` on subclasses.

```solidity:no-line-numbers
function _withdraw(address _token, uint256 _amount, address _recipient) internal virtual returns (uint256 withdrawn)
```

##### Arguments

| Name | Type | Description |
| ---- | ---- | ----------- |
| _token | address | Underlying ERC-20 address (or `address(0)` on native-capable subclasses) |
| _amount | uint256 | Requested underlying amount to withdraw |
| _recipient | address | Address receiving the redeemed funds |

##### Return values

| Name | Type | Description |
| ---- | ---- | ----------- |
| withdrawn | uint256 | Actual underlying amount redeemed |

#### _setRoute

**Dev notes:** \
Unified route state machine handling `AVAX`/`WAVAX` alias validation, `principalStaked == 0` guard,
receipt-token tracking registration/cleanup (`isAToken` / `supportedATokens` and `isQiToken` / `supportedQiTokens`),
storage updates, and `MarketUpdated` + `TokenRouteUpdated` event emission.

```solidity:no-line-numbers
function _setRoute(address _underlyingToken, enum AaveYieldAdapter.Venue _venue, address _target, uint256 _reserveId) internal
```

##### Arguments

| Name | Type | Description |
| ---- | ---- | ----------- |
| _underlyingToken | address | Underlying token being configured or disabled |
| _venue | enum AaveYieldAdapter.Venue | New target `Venue` (`NONE` to disable) |
| _target | address | Target `aToken`, `ISpoke`, or `qiToken` address (`address(0)` when disabling) |
| _reserveId | uint256 | Target Aave V4 `reserveId` (`0` for `AAVE_V3`, `BENQI`, and `NONE`) |

#### _registerRouteShare

**Dev notes:** \
Tracks active receipt/share tokens (`aToken` on Aave V3; extended for `qiToken` in `AvalancheYieldAdapter`)

```solidity:no-line-numbers
function _registerRouteShare(enum AaveYieldAdapter.Venue _venue, address _target) internal virtual
```

##### Arguments

| Name | Type | Description |
| ---- | ---- | ----------- |
| _venue | enum AaveYieldAdapter.Venue | Configured venue |
| _target | address | Configured venue target contract |

#### _unregisterRouteShare

**Dev notes:** \
Unregisters outgoing receipt/share tokens when a route is migrated or disabled

```solidity:no-line-numbers
function _unregisterRouteShare(enum AaveYieldAdapter.Venue _venue, address _target) internal virtual
```

##### Arguments

| Name | Type | Description |
| ---- | ---- | ----------- |
| _venue | enum AaveYieldAdapter.Venue | Previous venue being replaced or disabled |
| _target | address | Previous venue target contract |

#### _resolveAaveAsset

**Dev notes:** \
Resolves the ERC-20 reserve asset used by Aave V3/V4 for `_token` (reverts on `address(0)` in ERC-20-only base)

```solidity:no-line-numbers
function _resolveAaveAsset(address _token) internal view virtual returns (address)
```

##### Arguments

| Name | Type | Description |
| ---- | ---- | ----------- |
| _token | address | Underlying token address |

##### Return values

| Name | Type | Description |
| ---- | ---- | ----------- |
| [0] | address | address ERC-20 reserve asset address |

#### _prepareAaveSupplyAsset

**Dev notes:** \
Prepares the ERC-20 asset prior to supplying into Aave V3/V4 (auto-wraps native gas token on child adapters)

```solidity:no-line-numbers
function _prepareAaveSupplyAsset(address _token, uint256) internal virtual returns (address)
```

##### Arguments

| Name | Type | Description |
| ---- | ---- | ----------- |
| _token | address | Underlying token address |
|  | uint256 |  |

##### Return values

| Name | Type | Description |
| ---- | ---- | ----------- |
| [0] | address | address ERC-20 token address ready to be approved and supplied |

#### _deliverAaveProceeds

**Dev notes:** \
Delivers redeemed Aave proceeds held by `address(this)` to `_recipient` (unwrapping native tokens on subclasses)

```solidity:no-line-numbers
function _deliverAaveProceeds(address, address _reserveAsset, uint256 _withdrawn, address _recipient) internal virtual
```

##### Arguments

| Name | Type | Description |
| ---- | ---- | ----------- |
|  | address |  |
| _reserveAsset | address | ERC-20 reserve asset redeemed from Aave |
| _withdrawn | uint256 | Amount redeemed |
| _recipient | address | Destination address |

#### _validateNoSharedAssetAlias

**Dev notes:** \
Hook overridden in `AvalancheYieldAdapter` to prevent `address(0)` (native AVAX) and `WAVAX`
from sharing the exact same Aave V3 `aToken` or Aave V4 `(spoke, reserveId)` position.

```solidity:no-line-numbers
function _validateNoSharedAssetAlias(address, enum AaveYieldAdapter.Venue, address, uint256) internal view virtual
```

#### _configureAaveV3Provider

**Dev notes:** \
Resolves and stores `addressesProvider`, `aavePool`, and optional `rewardsController`

```solidity:no-line-numbers
function _configureAaveV3Provider(address _addressesProvider) internal
```

##### Arguments

| Name | Type | Description |
| ---- | ---- | ----------- |
| _addressesProvider | address | Aave V3 PoolAddressesProvider contract address |

