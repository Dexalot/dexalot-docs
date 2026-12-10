---
headerDepth: 4
---

# AaveV4Adapter

**AaveV4Adapter**

ERC-20 yield adapter integrating Dexalot PortfolioMain with Aave V4 Spoke/Hub markets.

**Dev notes:** \
Design rationale — ERC-20 only &amp; Spoke/Reserve routing:
     - Like &#x60;AaveAdapter&#x60; (V3), on chains with &#x60;nativeDepositsRestricted &#x3D;&#x3D; true&#x60; (e.g., Arbitrum One, Base),
       incoming native ETH deposits are wrapped into &#x60;WETH&#x60; inside &#x60;PortfolioMain.depositNative&#x60; and
       unwrapped only on withdrawal when &#x60;Options.UNWRAP&#x60; is requested. &#x60;AaveV4Adapter&#x60; operates exclusively
       on ERC-20 reserves (&#x60;WETH&#x60;, &#x60;USDC&#x60;, &#x60;USDT&#x60;, etc.).
     - In Aave V4, positions are non-tokenized (tracked inside the &#x60;Spoke&#x60; by &#x60;(reserveId, user)&#x60; rather than
       rebasing ERC-20 &#x60;aToken&#x60; contracts), and liquidity sits centrally in each reserve&#x27;s &#x60;Hub&#x60;.
     - Core Aave V4 Spoke/Hub interactions are shared via &#x60;AaveV4Logic&#x60; with &#x60;AvalancheYieldAdapter&#x60;.

## Struct Types

### MarketConfig

Per-token Aave V4 Spoke and reserve routing configuration

```solidity
struct MarketConfig {
  address spoke;
  uint256 reserveId;
  bool enabled;
}
```

## Variables

### Public

| Name | Type |
| --- | --- |
| VERSION | bytes32 |
| defaultSpoke | contract IAaveV4Spoke |
| tokenMarkets | mapping(address &#x3D;&gt; struct AaveV4Adapter.MarketConfig) |

### Private

| Name | Type |
| --- | --- |
| __gap | uint256[50] |

## Methods

### Public

#### isTokenSupported

Checks whether an Aave V4 reserve is enabled for `_token`

```solidity:no-line-numbers
function isTokenSupported(address _token) public view returns (bool)
```

##### Arguments

| Name | Type | Description |
| ---- | ---- | ----------- |
| _token | address | Underlying ERC-20 address |

##### Return values

| Name | Type | Description |
| ---- | ---- | ----------- |
| [0] | bool | bool True if a Spoke reserve is configured and enabled |

#### getTotalUnderlying

Returns this adapter's total underlying balance (principal + accrued interest) in Aave V4

```solidity:no-line-numbers
function getTotalUnderlying(address _token) public view returns (uint256)
```

##### Arguments

| Name | Type | Description |
| ---- | ---- | ----------- |
| _token | address | Underlying ERC-20 address |

##### Return values

| Name | Type | Description |
| ---- | ---- | ----------- |
| [0] | uint256 | uint256 Current supplied underlying balance for `_token` |

#### getAvailableLiquidity

Returns the unborrowed liquid cash currently held by the reserve's Hub for `_token`

```solidity:no-line-numbers
function getAvailableLiquidity(address _token) public view returns (uint256)
```

##### Arguments

| Name | Type | Description |
| ---- | ---- | ----------- |
| _token | address | Underlying ERC-20 address |

##### Return values

| Name | Type | Description |
| ---- | ---- | ----------- |
| [0] | uint256 | uint256 Available underlying liquidity in the Aave V4 Hub |

### External

#### initialize

Initializes the AaveV4Adapter proxy

```solidity:no-line-numbers
function initialize(address _portfolioMain, address _defaultSpoke) external
```

##### Arguments

| Name | Type | Description |
| ---- | ---- | ----------- |
| _portfolioMain | address | Address of PortfolioMain |
| _defaultSpoke | address | Default Aave V4 Spoke contract address (can be zero if set per market later) |

#### setDefaultSpoke

Updates the default Aave V4 Spoke contract address

**Dev notes:** \
Only callable by `DEFAULT_ADMIN_ROLE`. Reverts on `address(0)`.
     OPERATIONAL NOTE: Updating `defaultSpoke` does NOT alter already-configured `tokenMarkets[token]`
     entries, which store their explicit `spoke` address. To migrate an existing token to the new
     `defaultSpoke`, first `harvestYield`, unwind `principalStaked` to `0`, and then call `setSupportedToken(token, true)`.

```solidity:no-line-numbers
function setDefaultSpoke(address _defaultSpoke) external
```

##### Arguments

| Name | Type | Description |
| ---- | ---- | ----------- |
| _defaultSpoke | address | New default Spoke contract address |

#### setSupportedMarket

Enables or disables Aave V4 staking support for `_underlyingToken` on a specific `(spoke, reserveId)`

**Dev notes:** \
Only callable by `DEFAULT_ADMIN_ROLE`.
     OPERATIONAL RUNBOOK — Disabling or Migrating an Aave V4 Market:
     1. Set `PortfolioMain.setYieldStakeBps(symbol, 0)` so idle funds are not re-staked.
     2. Unwind principal via `withdrawPrincipalToPortfolio(_underlyingToken)` and call `harvestYield(symbol)`
        BEFORE disabling or re-pointing `(spoke, reserveId)`—because Aave V4 positions are non-tokenized
        inside the Spoke, deleting or re-pointing `tokenMarkets[_underlyingToken]` zeroes `getTotalUnderlying`
        for the old reserve and strands any unharvested yield unless re-pointed back.
     Intentionally gates only on `principalStaked == 0` so external donations or impaired markets cannot
     block admin unwinds.

```solidity:no-line-numbers
function setSupportedMarket(address _underlyingToken, address _spoke, uint256 _reserveId, bool _enabled) external
```

##### Arguments

| Name | Type | Description |
| ---- | ---- | ----------- |
| _underlyingToken | address | Underlying ERC-20 address |
| _spoke | address | Aave V4 Spoke contract address (`address(0)` defaults to `defaultSpoke` when enabling) |
| _reserveId | uint256 | Reserve ID within `_spoke` |
| _enabled | bool | True to enable the market, false to disable it |

#### setSupportedToken

Convenience helper to enable/disable `_underlyingToken` on `defaultSpoke` by looking up its `reserveId`

**Dev notes:** \
Only callable by `DEFAULT_ADMIN_ROLE`.
     OPERATIONAL RUNBOOK — Disabling or Migrating an Aave V4 Market:
     1. Set `PortfolioMain.setYieldStakeBps(symbol, 0)` so idle funds are not re-staked.
     2. Unwind principal via `withdrawPrincipalToPortfolio(_underlyingToken)` and call `harvestYield(symbol)`
        BEFORE disabling or re-pointing `(spoke, reserveId)`—because Aave V4 positions are non-tokenized
        inside the Spoke, deleting or re-pointing `tokenMarkets[_underlyingToken]` zeroes `getTotalUnderlying`
        for the old reserve and strands any unharvested yield unless re-pointed back.
     Intentionally gates only on `principalStaked == 0` so external donations or impaired markets cannot
     block admin unwinds.

```solidity:no-line-numbers
function setSupportedToken(address _underlyingToken, bool _enabled) external
```

##### Arguments

| Name | Type | Description |
| ---- | ---- | ----------- |
| _underlyingToken | address | Underlying ERC-20 address |
| _enabled | bool | True to enable, false to disable |

### Internal

#### _supply

Supplies `_amount` of `_token` into its configured Aave V4 Spoke reserve and reconciles principal

```solidity:no-line-numbers
function _supply(address _token, uint256 _amount) internal
```

##### Arguments

| Name | Type | Description |
| ---- | ---- | ----------- |
| _token | address | Underlying ERC-20 address |
| _amount | uint256 | Amount of underlying asset to supply |

#### _withdraw

Withdraws up to `_amount` of `_token` from its configured Aave V4 Spoke reserve and forwards to `_recipient`

```solidity:no-line-numbers
function _withdraw(address _token, uint256 _amount, address _recipient) internal returns (uint256 withdrawn)
```

##### Arguments

| Name | Type | Description |
| ---- | ---- | ----------- |
| _token | address | Underlying ERC-20 address |
| _amount | uint256 | Requested underlying amount to withdraw |
| _recipient | address | Address receiving the redeemed funds |

##### Return values

| Name | Type | Description |
| ---- | ---- | ----------- |
| withdrawn | uint256 | Actual underlying amount withdrawn from Aave V4 |

