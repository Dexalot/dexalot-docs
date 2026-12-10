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

