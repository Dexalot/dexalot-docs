---
headerDepth: 4
---

# IAaveV4Hub

**IAaveV4Hub**

Minimal canonical Aave V4 IHubBase interface for querying available asset liquidity

## Methods

### External

#### getAssetLiquidity

Returns the unborrowed liquid cash currently held by the Hub for `assetId`

```solidity:no-line-numbers
function getAssetLiquidity(uint256 assetId) external view returns (uint256)
```

##### Arguments

| Name | Type | Description |
| ---- | ---- | ----------- |
| assetId | uint256 | Hub asset identifier associated with a Spoke reserve |

##### Return values

| Name | Type | Description |
| ---- | ---- | ----------- |
| [0] | uint256 | uint256 Available underlying liquidity in the Hub |

# IAaveV4Spoke

**IAaveV4Spoke**

Minimal canonical Aave V4 ISpoke interface for supply, withdrawal, reserve lookup, and user position queries

## Struct Types

### Reserve

**Dev notes:** \
Matches canonical Aave V4 `ISpoke.Reserve` ABI layout (`ReserveFlags` is `uint8` bitmask:
bit 0 = paused, bit 1 = frozen, bit 2 = borrowable, bit 3 = liquidatable, bit 4 = receiveSharesEnabled)

```solidity
struct Reserve {
  address underlying;
  contract IAaveV4Hub hub;
  uint16 assetId;
  uint8 decimals;
  uint24 dynamicConfigKey;
  uint24 collateralRisk;
  uint8 flags;
}
```

## Methods

### External

#### supply

Supplies `amount` of the reserve's underlying asset into the Spoke on behalf of `onBehalfOf`

```solidity:no-line-numbers
function supply(uint256 reserveId, uint256 amount, address onBehalfOf) external returns (uint256 shares, uint256 suppliedAmount)
```

##### Arguments

| Name | Type | Description |
| ---- | ---- | ----------- |
| reserveId | uint256 | Sequential reserve identifier within the Spoke |
| amount | uint256 | Amount of underlying tokens to supply |
| onBehalfOf | address | Address credited with the supplied shares |

##### Return values

| Name | Type | Description |
| ---- | ---- | ----------- |
| shares | uint256 | Amount of supply shares minted |
| suppliedAmount | uint256 | Actual underlying amount supplied |

#### withdraw

Withdraws up to `amount` of the reserve's underlying asset from `onBehalfOf`'s position

**Dev notes:** \
Transfers withdrawn underlying directly to `msg.sender` (when `onBehalfOf == address(this)`)

```solidity:no-line-numbers
function withdraw(uint256 reserveId, uint256 amount, address onBehalfOf) external returns (uint256 shares, uint256 withdrawnAmount)
```

##### Arguments

| Name | Type | Description |
| ---- | ---- | ----------- |
| reserveId | uint256 | Sequential reserve identifier within the Spoke |
| amount | uint256 | Requested underlying amount to withdraw (`type(uint256).max` for full position) |
| onBehalfOf | address | Address whose supply position is reduced |

##### Return values

| Name | Type | Description |
| ---- | ---- | ----------- |
| shares | uint256 | Amount of supply shares burned |
| withdrawnAmount | uint256 | Actual underlying amount withdrawn |

#### getReserveCount

Returns total number of reserves registered on this Spoke

```solidity:no-line-numbers
function getReserveCount() external view returns (uint256)
```

#### getReserve

Returns reserve configuration & Hub mapping for `reserveId`

```solidity:no-line-numbers
function getReserve(uint256 reserveId) external view returns (struct IAaveV4Spoke.Reserve)
```

#### getUserSuppliedAssets

Returns `user`'s current supplied underlying value (principal + accrued interest) for `reserveId`

```solidity:no-line-numbers
function getUserSuppliedAssets(uint256 reserveId, address user) external view returns (uint256)
```

