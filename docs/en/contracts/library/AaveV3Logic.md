---
headerDepth: 4
---

# AaveV3Logic

**AaveV3Logic**

Shared internal library for Aave V3 Pool/RewardsController resolution,
reserve validation, liquidity queries, supply, and withdrawal with rounding-dust fallback.

**Dev notes:** \
All functions are `internal`, so Solidity inlines them directly into `AaveYieldAdapter`
and `AvalancheYieldAdapter` with zero delegatecall/external-call overhead while maintaining
a single source of truth for Aave V3 protocol interactions. Caller sets ERC-20 allowance prior to `supply`.

## Variables

### Internal

| Name | Type |
| --- | --- |
| AAVE_V3_PAUSED_MASK | uint256 |
| INCENTIVES_CONTROLLER_ID | bytes32 |

## Methods

### Internal

#### resolveProvider

Resolves `IAaveV3Pool` and optional `IAaveRewardsController` from `PoolAddressesProvider`

**Dev notes:** \
Reverts with `DexalotErrors.ZeroAddress()` if `_provider` or the resolved `Pool` is `address(0)`

```solidity:no-line-numbers
function resolveProvider(address _provider) internal view returns (address pool, address incentives)
```

##### Arguments

| Name | Type | Description |
| ---- | ---- | ----------- |
| _provider | address | Aave V3 PoolAddressesProvider address |

##### Return values

| Name | Type | Description |
| ---- | ---- | ----------- |
| pool | address | Resolved non-zero Aave V3 Pool contract |
| incentives | address | Resolved Aave V3 RewardsController (`address(0)` if unset on provider) |

#### validateAndGetAToken

Validates that `_underlyingAsset` has an active, unpaused Aave V3 reserve and returns its `aToken`

**Dev notes:** \
Reads word 0 (`configuration.data`) and word 8 (`aTokenAddress`) from `getReserveData` via
`staticcall` to avoid generating 15-field nested struct ABI-decoding bytecode. Reverts with
`YieldErrors.InvalidMarketConfiguration()` if the reserve is unconfigured or paused.

```solidity:no-line-numbers
function validateAndGetAToken(address _pool, address _underlyingAsset) internal view returns (address aTokenAddr)
```

##### Arguments

| Name | Type | Description |
| ---- | ---- | ----------- |
| _pool | address | Aave V3 Pool address |
| _underlyingAsset | address | ERC-20 underlying asset address (e.g., `USDC`, `WETH`, or `WAVAX`) |

##### Return values

| Name | Type | Description |
| ---- | ---- | ----------- |
| aTokenAddr | address | Corresponding rebasing Aave V3 `aToken` address |

#### getTotalUnderlying

Returns `_account`'s total supplied underlying balance (principal + rebasing `aToken` yield)

```solidity:no-line-numbers
function getTotalUnderlying(address _aToken, address _account) internal view returns (uint256)
```

##### Arguments

| Name | Type | Description |
| ---- | ---- | ----------- |
| _aToken | address | Aave V3 `aToken` contract address |
| _account | address | Adapter address holding the `aToken` balance |

##### Return values

| Name | Type | Description |
| ---- | ---- | ----------- |
| [0] | uint256 | uint256 Current `aToken` balance (1:1 with underlying asset) |

#### getAvailableLiquidity

Returns the unborrowed liquid cash currently available in the Aave V3 reserve

**Dev notes:** \
Returns 0 if the reserve is unconfigured or paused on Aave V3. Uses the pool's virtual balance
because Aave reverts when more than that is withdrawn. The `aToken`'s own token balance can be higher,
as it includes tokens sent to it directly.

```solidity:no-line-numbers
function getAvailableLiquidity(address _pool, address _underlyingAsset) internal view returns (uint256)
```

##### Arguments

| Name | Type | Description |
| ---- | ---- | ----------- |
| _pool | address | Aave V3 Pool address |
| _underlyingAsset | address | ERC-20 underlying asset address |

##### Return values

| Name | Type | Description |
| ---- | ---- | ----------- |
| [0] | uint256 | uint256 Available underlying cash in the Aave V3 reserve |

#### supply

Supplies pre-approved `_amount` of ERC-20 `_supplyAsset` to Aave V3 `_pool` on behalf of `address(this)`

**Dev notes:** \
Measures actual `aToken` balance increase (`postAToken - preAToken`) so caller can bound
any `rayDiv` scaled-balance mint truncation via `_recordPrincipalSupplied`.

```solidity:no-line-numbers
function supply(address _pool, address _aToken, address _supplyAsset, uint256 _amount) internal returns (uint256 credited)
```

##### Arguments

| Name | Type | Description |
| ---- | ---- | ----------- |
| _pool | address | Aave V3 Pool address |
| _aToken | address | Aave V3 `aToken` contract address |
| _supplyAsset | address | ERC-20 token address being supplied (must already be approved to `_pool`) |
| _amount | uint256 | Nominal amount to supply |

##### Return values

| Name | Type | Description |
| ---- | ---- | ----------- |
| credited | uint256 | Actual `aToken` balance increase credited by Aave V3 |

#### withdraw

Withdraws up to `_amount` of `_reserveAsset` from Aave V3 `_pool` directly to `_to`

**Dev notes:** \
Clamps `_amount` to `address(this)`'s `aToken` balance (`available`) if Aave's scaled-balance
(`rayMul`/`rayDiv`) rounding leaves `available` slightly below `_amount`, preventing dust rounding
from reverting redemptions. When `_maxFallbackCap != 0` (withdrawing principal to `portfolioMain`
with no unharvested yield above `principalStaked + 1`) and available pool cash covers `available`,
falls back to `type(uint256).max` so exact full-position share burns never revert on ceil rounding
and never issue a guaranteed-failing second call on illiquidity.

```solidity:no-line-numbers
function withdraw(address _pool, address _aToken, address _reserveAsset, uint256 _amount, address _to, uint256 _maxFallbackCap) internal returns (uint256 withdrawn)
```

##### Arguments

| Name | Type | Description |
| ---- | ---- | ----------- |
| _pool | address | Aave V3 Pool address |
| _aToken | address | Aave V3 `aToken` contract address |
| _reserveAsset | address | ERC-20 underlying asset address (e.g., `USDC`, `WETH`, or `WAVAX`) |
| _amount | uint256 | Requested underlying amount to withdraw |
| _to | address | Recipient receiving the redeemed ERC-20 tokens (`_recipient` or `address(this)` when unwrapping) |
| _maxFallbackCap | uint256 | `principalStaked + 1` when withdrawing principal to `portfolioMain`, or `0` to disable max-fallback |

##### Return values

| Name | Type | Description |
| ---- | ---- | ----------- |
| withdrawn | uint256 | Actual underlying ERC-20 amount withdrawn from Aave V3 |

