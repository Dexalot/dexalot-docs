---
headerDepth: 4
---

# AaveAdapter

**AaveAdapter**

ERC-20 yield adapter integrating Dexalot PortfolioMain with Aave V3 markets (e.g., Arbitrum One, Base, BSC).

**Dev notes:** \
Design rationale — ERC-20 only (no &#x60;WrappedTokenGatewayV3&#x60;):
     On chains with &#x60;nativeDepositsRestricted &#x3D;&#x3D; true&#x60; (Arbitrum One, Base), incoming native ETH deposits
     are wrapped into &#x60;WETH&#x60; inside &#x60;PortfolioMain.depositNative&#x60;, held as ERC-20 &#x60;WETH&#x60;, and only unwrapped
     upon withdrawal when &#x60;Options.UNWRAP&#x60; is requested. &#x60;AaveAdapter&#x60; interacts directly with
     &#x60;IAaveV3Pool&#x60; for &#x60;WETH&#x60; and all other ERC-20 reserves (&#x60;USDT&#x60;, &#x60;USDC&#x60;, etc.), avoiding the complexity
     and extra approval hops of Aave&#x27;s &#x60;WrappedTokenGatewayV3&#x60;.

     Canonical &#x60;PoolAddressesProvider&#x60; Reference Addresses:
     - Arbitrum One (42161): 0xa97684ead0e402dC232d5A977953DF7ECBaB3CDb
     - Base (8453):          0xe20fCBdBfFC4Dd138cE8b2E6FBb6CB49777ad64D
     - BNB Chain (56):       0xff75B6da14FfbbfD355Daf7a2731456b3562Ba6D

## Variables

### Public

| Name | Type |
| --- | --- |
| VERSION | bytes32 |
| addressesProvider | contract IPoolAddressesProvider |
| aavePool | contract IAaveV3Pool |
| isAToken | mapping(address &#x3D;&gt; bool) |
| rewardsController | contract IAaveRewardsController |
| supportedATokens | address[] |
| tokenToAToken | mapping(address &#x3D;&gt; address) |

### Private

| Name | Type |
| --- | --- |
| AAVE_V3_PAUSED_MASK | uint256 |
| INCENTIVES_CONTROLLER_ID | bytes32 |
| __gap | uint256[50] |

## Methods

### Public

#### isTokenSupported

Checks whether an Aave V3 reserve is enabled for `_token`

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
| [0] | bool | bool True if an `aToken` reserve is configured |

#### getTotalUnderlying

Returns this adapter's total underlying balance (principal + rebasing `aToken` yield)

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
| [0] | uint256 | uint256 Current `aToken` balance (1:1 with underlying asset) |

#### getAvailableLiquidity

Returns the unborrowed liquid cash currently held by the Aave V3 `aToken` reserve

**Dev notes:** \
Returns 0 if the reserve is unconfigured or paused on Aave V3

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
| [0] | uint256 | uint256 Available underlying cash in the Aave V3 reserve |

### External

#### initialize

Initializes the AaveAdapter proxy by resolving `Pool` and `RewardsController` from `PoolAddressesProvider`

```solidity:no-line-numbers
function initialize(address _portfolioMain, address _addressesProvider) external
```

##### Arguments

| Name | Type | Description |
| ---- | ---- | ----------- |
| _portfolioMain | address | Address of PortfolioMain |
| _addressesProvider | address | Address of the Aave V3 PoolAddressesProvider for this network |

#### setSupportedToken

Enables or disables Aave V3 staking support for an underlying ERC-20 asset (including WETH)

**Dev notes:** \
Queries `aavePool.getReserveData(_underlyingToken).aTokenAddress` to verify the reserve exists on Aave V3.
     Maintains `supportedATokens` so `claimAndSweepRewards` can claim incentives across all active reserves.
     Reverts if `_underlyingToken == address(0)` because native ETH is wrapped by `PortfolioMain`, or if
     disabling/replacing an active reserve that still has `principalStaked[_underlyingToken] != 0`.

     OPERATIONAL RUNBOOK — Disabling or Replacing an Aave V3 Reserve:
     1. Call `PortfolioMain.setYieldStakeBps(symbol, 0)` and unwind via `withdrawPrincipalToPortfolio(_underlyingToken)`.
     2. Call `harvestYield(symbol)` BEFORE `setSupportedToken(_underlyingToken, false)` so residual rebasing
        `aToken` interest is redeemed and credited to `bridgeFeeCollected` while `tokenToAToken` is still mapped.
     3. Call `claimAndSweepRewards(recipient)` BEFORE `setSupportedToken(_underlyingToken, false)` because
        disabling removes `existingAToken` from `supportedATokens[]` (any unclaimed incentives after removal
        can still be recovered selectively via `claimReward([oldAToken], reward, type(uint256).max, recipient)`).
     4. Warning: Once `isAToken[existingAToken]` is cleared to `false`, `sweepToken(existingAToken, ...)` is no
        longer blocked—always harvest yield before disabling.

```solidity:no-line-numbers
function setSupportedToken(address _underlyingToken, bool _enabled) external
```

##### Arguments

| Name | Type | Description |
| ---- | ---- | ----------- |
| _underlyingToken | address | Underlying ERC-20 address |
| _enabled | bool | True to enable the reserve, false to disable it |

#### setRewardsController

Overrides or updates the Aave V3 RewardsController address for claiming liquidity mining incentives

```solidity:no-line-numbers
function setRewardsController(address _rewardsController) external
```

##### Arguments

| Name | Type | Description |
| ---- | ---- | ----------- |
| _rewardsController | address | Address of the Aave V3 RewardsController (`address(0)` to disable) |

#### claimAndSweepRewards

Claims all accrued Aave V3 liquidity mining rewards across all supported `aToken` reserves
        and sends them directly to `_recipient`.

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

Selectively claims a single `_reward` token across specified `_assets` (`aToken` addresses)
        and sends it directly to `_recipient`.

**Dev notes:** \
Fallback when `claimAndSweepRewards` reverts due to an unrelated reward's `TransferStrategy`
     (e.g., temporary underfunding during emissions top-ups). Pass `type(uint256).max` for `_amount`
     to claim 100% of accrued `_reward`.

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

#### _isProtocolShare

Returns whether `_token` is an active Aave V3 `aToken` share contract

**Dev notes:** \
Prevents `BaseYieldAdapter.sweepToken` from extracting staked `aToken` shares

```solidity:no-line-numbers
function _isProtocolShare(address _token) internal view returns (bool)
```

##### Arguments

| Name | Type | Description |
| ---- | ---- | ----------- |
| _token | address | Token address to check |

##### Return values

| Name | Type | Description |
| ---- | ---- | ----------- |
| [0] | bool | bool True if `_token` is a tracked `aToken` |

#### _supply

Supplies `_amount` of ERC-20 `_token` to Aave V3

**Dev notes:** \
Sets allowance for `aavePool` to `_amount` via `forceApprove`, supplies to Aave V3,
     and delegates balance-increase verification and stateless rounding reconciliation to `_recordPrincipalSupplied`.

```solidity:no-line-numbers
function _supply(address _token, uint256 _amount) internal
```

##### Arguments

| Name | Type | Description |
| ---- | ---- | ----------- |
| _token | address | Underlying ERC-20 address |
| _amount | uint256 | Nominal amount to supply |

#### _withdraw

Withdraws up to `_amount` of ERC-20 `_token` from Aave V3 directly to `_recipient`

**Dev notes:** \
Clamps `_amount` to the adapter's `aToken` balance (`available`) if Aave's scaled-balance
     (`rayMul`/`rayDiv`) rounding leaves `available` slightly below `_amount`, preventing dust
     rounding from reverting redemptions. Falls back to `type(uint256).max` when withdrawing
     principal to `portfolioMain` with no unharvested yield above `principalStaked[_token] + 1`.

```solidity:no-line-numbers
function _withdraw(address _token, uint256 _amount, address _recipient) internal returns (uint256 withdrawn)
```

##### Arguments

| Name | Type | Description |
| ---- | ---- | ----------- |
| _token | address | Underlying ERC-20 address |
| _amount | uint256 | Requested underlying amount to withdraw |
| _recipient | address | Address receiving the withdrawn funds |

##### Return values

| Name | Type | Description |
| ---- | ---- | ----------- |
| withdrawn | uint256 | Actual underlying amount withdrawn from Aave V3 |

#### _removeSupportedAToken

**Dev notes:** \
Swap-and-pop helper to remove an `aToken` from `supportedATokens` when disabled

```solidity:no-line-numbers
function _removeSupportedAToken(address _aToken) internal
```

##### Arguments

| Name | Type | Description |
| ---- | ---- | ----------- |
| _aToken | address | Address of the `aToken` to remove from `supportedATokens` |

