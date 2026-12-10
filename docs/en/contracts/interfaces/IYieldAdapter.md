---
headerDepth: 4
---

# IYieldAdapter

**IYieldAdapter**

Minimal Vault-Buffer interface between &#x60;PortfolioMain&#x60; and external lending-protocol yield adapters.

**Dev notes:** \
Under the Keeper-Driven Vault Buffer architecture:
     - User deposits stay idle in &#x60;PortfolioMain&#x60; and never call external lending protocols directly.
     - Periodic staking and target-ratio unwinding are executed asynchronously by &#x60;KEEPER_ROLE&#x60; / &#x60;DEFAULT_ADMIN_ROLE&#x60;
       via &#x60;rebalanceYield&#x60; on the concrete adapter.
     - User withdrawals consume idle &#x60;PortfolioMain&#x60; reserves first and only invoke &#x60;onWithdraw&#x60; for the exact
       mandatory &#x60;shortfall&#x60; when a withdrawal exceeds idle reserves.

## Methods

### External

#### portfolioMain

Returns the linked `PortfolioMain` contract that owns staked user funds

```solidity:no-line-numbers
function portfolioMain() external view returns (address)
```

##### Return values

| Name | Type | Description |
| ---- | ---- | ----------- |
| [0] | address | address Address of `PortfolioMain` |

#### setPortfolioMain

Updates the linked `PortfolioMain` address

```solidity:no-line-numbers
function setPortfolioMain(address _portfolioMain) external
```

##### Arguments

| Name | Type | Description |
| ---- | ---- | ----------- |
| _portfolioMain | address | New `PortfolioMain` contract address |

#### principalStaked

Returns the tracked user principal currently staked for `_token` (`address(0)` for native gas token)

```solidity:no-line-numbers
function principalStaked(address _token) external view returns (uint256)
```

##### Arguments

| Name | Type | Description |
| ---- | ---- | ----------- |
| _token | address | Underlying ERC-20 address, or `address(0)` for native gas token |

##### Return values

| Name | Type | Description |
| ---- | ---- | ----------- |
| [0] | uint256 | uint256 Staked principal in underlying token base units |

#### hasStakedPrincipal

Returns true if any token registered in `PortfolioMain` still has non-zero `principalStaked`

```solidity:no-line-numbers
function hasStakedPrincipal() external view returns (bool)
```

##### Return values

| Name | Type | Description |
| ---- | ---- | ----------- |
| [0] | bool | bool True if any registered asset has staked principal remaining |

#### onWithdraw

Redeems up to `_amount` of principal from the external yield protocol back to `PortfolioMain`
        to cover a user withdrawal shortfall

```solidity:no-line-numbers
function onWithdraw(address _token, uint256 _amount) external returns (uint256 withdrawn)
```

##### Arguments

| Name | Type | Description |
| ---- | ---- | ----------- |
| _token | address | Underlying ERC-20 address, or `address(0)` for native gas token |
| _amount | uint256 | Mandatory shortfall amount requested by `PortfolioMain` |

##### Return values

| Name | Type | Description |
| ---- | ---- | ----------- |
| withdrawn | uint256 | Actual underlying amount returned to `PortfolioMain` |

#### getAvailableLiquidity

Returns the unborrowed liquid cash currently available in the underlying lending market

```solidity:no-line-numbers
function getAvailableLiquidity(address _token) external view returns (uint256)
```

##### Arguments

| Name | Type | Description |
| ---- | ---- | ----------- |
| _token | address | Underlying asset address (`address(0)` for native gas token) |

##### Return values

| Name | Type | Description |
| ---- | ---- | ----------- |
| [0] | uint256 | uint256 Available liquid underlying tokens in the lending market |

#### isTokenSupported

Returns whether `_token` has an active yield market configured in this adapter

```solidity:no-line-numbers
function isTokenSupported(address _token) external view returns (bool)
```

##### Arguments

| Name | Type | Description |
| ---- | ---- | ----------- |
| _token | address | Underlying asset address (`address(0)` for native gas token) |

##### Return values

| Name | Type | Description |
| ---- | ---- | ----------- |
| [0] | bool | bool True if `_token` is supported by this adapter |

#### getTotalUnderlying

Returns the total underlying balance (principal + accrued interest) held by this adapter

**Dev notes:** \
Non-view because lending protocols such as BENQI accrue interest inside `balanceOfUnderlying`

```solidity:no-line-numbers
function getTotalUnderlying(address _token) external returns (uint256)
```

##### Arguments

| Name | Type | Description |
| ---- | ---- | ----------- |
| _token | address | Underlying asset address (`address(0)` for native gas token) |

##### Return values

| Name | Type | Description |
| ---- | ---- | ----------- |
| [0] | uint256 | uint256 Total underlying position in underlying token decimals |

