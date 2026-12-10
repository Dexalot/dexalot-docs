---
headerDepth: 4
---

# AaveV4Logic

**AaveV4Logic**

Shared internal library for Aave V4 Spoke/Hub reserve validation, liquidity queries,
        supply, and withdrawal with rounding-dust fallback.

**Dev notes:** \
All functions are &#x60;internal&#x60;, so Solidity inlines them directly into &#x60;AaveV4Adapter&#x60; and
     &#x60;AvalancheYieldAdapter&#x60; with zero delegatecall/external-call overhead while maintaining a
     single source of truth for Aave V4 protocol interactions.

## Variables

### Internal

| Name | Type |
| --- | --- |
| FROZEN_MASK | uint8 |
| PAUSED_MASK | uint8 |

## Methods

### Internal

#### getTotalUnderlying

Returns `_account`'s total supplied underlying balance (principal + accrued interest)

```solidity:no-line-numbers
function getTotalUnderlying(address _spoke, uint256 _reserveId, address _account) internal view returns (uint256)
```

##### Arguments

| Name | Type | Description |
| ---- | ---- | ----------- |
| _spoke | address | Aave V4 Spoke contract address |
| _reserveId | uint256 | Reserve ID within `_spoke` |
| _account | address | Adapter address holding the Spoke position |

##### Return values

| Name | Type | Description |
| ---- | ---- | ----------- |
| [0] | uint256 | uint256 Current supplied underlying balance |

#### getAvailableLiquidity

Returns the unborrowed liquid cash currently held by the reserve's Hub

**Dev notes:** \
Returns 0 if the reserve is paused or has no Hub configured

```solidity:no-line-numbers
function getAvailableLiquidity(address _spoke, uint256 _reserveId) internal view returns (uint256)
```

##### Arguments

| Name | Type | Description |
| ---- | ---- | ----------- |
| _spoke | address | Aave V4 Spoke contract address |
| _reserveId | uint256 | Reserve ID within `_spoke` |

##### Return values

| Name | Type | Description |
| ---- | ---- | ----------- |
| [0] | uint256 | uint256 Available underlying liquidity in the Aave V4 Hub |

#### validateReserve

Validates that `(_spoke, _reserveId)` matches `_expectedUnderlying` and is neither paused nor frozen

```solidity:no-line-numbers
function validateReserve(address _spoke, uint256 _reserveId, address _expectedUnderlying) internal view
```

##### Arguments

| Name | Type | Description |
| ---- | ---- | ----------- |
| _spoke | address | Aave V4 Spoke contract address |
| _reserveId | uint256 | Reserve ID within `_spoke` |
| _expectedUnderlying | address | Expected ERC-20 underlying token address |

#### findReserveId

Scans `_spoke` reserves to locate the `reserveId` for `_expectedUnderlying` and validates it

```solidity:no-line-numbers
function findReserveId(address _spoke, address _expectedUnderlying) internal view returns (uint256 reserveId)
```

##### Arguments

| Name | Type | Description |
| ---- | ---- | ----------- |
| _spoke | address | Aave V4 Spoke contract address |
| _expectedUnderlying | address | Expected ERC-20 underlying token address |

##### Return values

| Name | Type | Description |
| ---- | ---- | ----------- |
| reserveId | uint256 | Matching active reserve ID |

#### supply

Supplies `_amount` of ERC-20 `_supplyAsset` to `(_spoke, _reserveId)` on behalf of `address(this)`

```solidity:no-line-numbers
function supply(address _spoke, uint256 _reserveId, address _supplyAsset, uint256 _amount) internal returns (uint256 credited)
```

##### Arguments

| Name | Type | Description |
| ---- | ---- | ----------- |
| _spoke | address | Aave V4 Spoke contract address |
| _reserveId | uint256 | Reserve ID within `_spoke` |
| _supplyAsset | address | ERC-20 token address being supplied (e.g., `USDC`, `WETH`, or `WAVAX`) |
| _amount | uint256 | Nominal amount to supply |

##### Return values

| Name | Type | Description |
| ---- | ---- | ----------- |
| credited | uint256 | Actual increase in `getUserSuppliedAssets` credited by the Spoke |

#### withdraw

Withdraws up to `_amount` of `_reserveAsset` from `(_spoke, _reserveId)` to `address(this)`

**Dev notes:** \
If a finite withdrawal reverts due to share-burn rounding while `_allowMaxFallback` is true and
     `available <= _principalStaked + 1`, falls back to `type(uint256).max` to redeem the exact
     remaining share balance. Measures actual ERC-20 balance delta received by `address(this)`.

```solidity:no-line-numbers
function withdraw(address _spoke, uint256 _reserveId, address _reserveAsset, uint256 _amount, uint256 _principalStaked, bool _allowMaxFallback) internal returns (uint256 withdrawn)
```

##### Arguments

| Name | Type | Description |
| ---- | ---- | ----------- |
| _spoke | address | Aave V4 Spoke contract address |
| _reserveId | uint256 | Reserve ID within `_spoke` |
| _reserveAsset | address | ERC-20 token address returned by the Spoke/Hub |
| _amount | uint256 | Requested underlying amount to withdraw |
| _principalStaked | uint256 | Adapter's tracked `principalStaked` for the token |
| _allowMaxFallback | bool | True when withdrawing principal back to `portfolioMain` |

##### Return values

| Name | Type | Description |
| ---- | ---- | ----------- |
| withdrawn | uint256 | Actual underlying ERC-20 amount received by `address(this)` |

