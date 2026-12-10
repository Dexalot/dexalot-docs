---
headerDepth: 4
---

# IPortfolioMain

## Events

### BridgeFeesCredited

```solidity:no-line-numbers
event BridgeFeesCredited(bytes32 symbol, address from, uint256 amount)
```

## Methods

### External

#### addToken

```solidity:no-line-numbers
function addToken(bytes32 _symbol, address _tokenaddress, uint8 _decimals, uint8 _l1Decimals, uint256 _fee, uint256 _gasSwapRatio) external
```

#### getToken

```solidity:no-line-numbers
function getToken(bytes32 _symbol) external view returns (contract IERC20Upgradeable)
```

#### depositToken

```solidity:no-line-numbers
function depositToken(address _from, bytes32 _symbol, uint256 _quantity, enum IPortfolioBridge.BridgeProvider _bridge) external payable
```

#### tokenMap

```solidity:no-line-numbers
function tokenMap(bytes32 symbol) external view returns (contract IERC20Upgradeable)
```

#### yieldAdapter

```solidity:no-line-numbers
function yieldAdapter() external view returns (contract IYieldAdapter)
```

#### getDefaultBridgeProvider

```solidity:no-line-numbers
function getDefaultBridgeProvider() external view returns (enum IPortfolioBridge.BridgeProvider)
```

#### bridgeFeeCollected

```solidity:no-line-numbers
function bridgeFeeCollected(bytes32 _symbol) external view returns (uint256)
```

#### pullNativeForYield

```solidity:no-line-numbers
function pullNativeForYield(uint256 _amount) external
```

#### getMinDepositAmount

```solidity:no-line-numbers
function getMinDepositAmount(bytes32 _symbol) external view returns (uint256)
```

#### nativeDepositsRestricted

```solidity:no-line-numbers
function nativeDepositsRestricted() external view returns (bool)
```

#### creditYieldToBridgeFees

```solidity:no-line-numbers
function creditYieldToBridgeFees(bytes32 _symbol, uint256 _amount) external payable
```

#### fundBridgeFeeBuffer

Allows `DEFAULT_ADMIN_ROLE` to seed or top up `bridgeFeeCollected[_symbol]` directly
        so terminal lending-pool rounding dust is always absorbed without shaving user payouts

```solidity:no-line-numbers
function fundBridgeFeeBuffer(bytes32 _symbol, uint256 _amount) external payable
```

##### Arguments

| Name | Type | Description |
| ---- | ---- | ----------- |
| _symbol | bytes32 | Symbol of the token (including native) |
| _amount | uint256 | Amount of tokens to add to `bridgeFeeCollected[_symbol]` |

