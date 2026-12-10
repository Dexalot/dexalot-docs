---
headerDepth: 4
---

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

