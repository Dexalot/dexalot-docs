---
headerDepth: 4
---

# IPoolAddressesProvider

**IPoolAddressesProvider**

Minimal interface for Aave V3 PoolAddressesProvider registry

## Methods

### External

#### getPool

```solidity:no-line-numbers
function getPool() external view returns (address)
```

#### getAddress

```solidity:no-line-numbers
function getAddress(bytes32 id) external view returns (address)
```

# IAaveV3Pool

**IAaveV3Pool**

Minimal canonical Aave V3 IPool interface for supply, withdrawal, and reserve lookup

## Struct Types

### ReserveConfigurationMap

```solidity
struct ReserveConfigurationMap {
  uint256 data;
}
```
### ReserveData

```solidity
struct ReserveData {
  struct IAaveV3Pool.ReserveConfigurationMap configuration;
  uint128 liquidityIndex;
  uint128 currentLiquidityRate;
  uint128 variableBorrowIndex;
  uint128 currentVariableBorrowRate;
  uint128 currentStableBorrowRate;
  uint40 lastUpdateTimestamp;
  uint16 id;
  address aTokenAddress;
  address stableDebtTokenAddress;
  address variableDebtTokenAddress;
  address interestRateStrategyAddress;
  uint128 accruedToTreasury;
  uint128 unbacked;
  uint128 isolationModeTotalDebt;
}
```

## Methods

### External

#### supply

```solidity:no-line-numbers
function supply(address asset, uint256 amount, address onBehalfOf, uint16 referralCode) external
```

#### withdraw

```solidity:no-line-numbers
function withdraw(address asset, uint256 amount, address to) external returns (uint256)
```

#### getReserveData

```solidity:no-line-numbers
function getReserveData(address asset) external view returns (struct IAaveV3Pool.ReserveData)
```

#### getConfiguration

```solidity:no-line-numbers
function getConfiguration(address asset) external view returns (struct IAaveV3Pool.ReserveConfigurationMap)
```

#### getVirtualUnderlyingBalance

```solidity:no-line-numbers
function getVirtualUnderlyingBalance(address asset) external view returns (uint128)
```

# IAaveRewardsController

**IAaveRewardsController**

Minimal interface for Aave V3 RewardsController liquidity-mining incentive claims

## Methods

### External

#### claimAllRewards

Claims all rewards for a user across all given `aToken` assets and sends them to `to`

```solidity:no-line-numbers
function claimAllRewards(address[] assets, address to) external returns (address[] rewardsList, uint256[] claimedAmounts)
```

##### Arguments

| Name | Type | Description |
| ---- | ---- | ----------- |
| assets | address[] | Array of `aToken` addresses to claim incentives from |
| to | address | Destination address receiving the claimed rewards |

##### Return values

| Name | Type | Description |
| ---- | ---- | ----------- |
| rewardsList | address[] | List of reward token addresses claimed |
| claimedAmounts | uint256[] | Corresponding amounts claimed for each reward token |

#### claimRewards

```solidity:no-line-numbers
function claimRewards(address[] assets, uint256 amount, address to, address reward) external returns (uint256)
```

