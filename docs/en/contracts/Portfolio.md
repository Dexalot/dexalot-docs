---
headerDepth: 4
---

# Portfolio

**Abstract contract to be inherited in PortfolioMain and PortfolioSub**

Dexalot is omnichain and ERC20less. As of November 2024, it is connected to Avalanche C-Chain
(mainnet), Dexalot L1 (previously subnet), Arbitrum, Base, and Gunzilla L1.
Dexalot&#x27;s contracts don&#x27;t bridge any coins or tokens among chains, but rather lock them in
the PortfolioMain contract on the originating chain and communicate the users&#x27; holdings to its
counterpart smart contracts on Dexalot L1 for trading without deploying ERC20 contracts on Dexalot L1.
Dexalot is bridge-agnostic and supports ICM and LayerZero.
Because of this architecture, a Dexalot L1 wallet only houses ALOT (&quot;Gas Tank&quot;), while all trading
assets are handled inside PortfolioSub on the L1.
PortfolioBridgeMain and PortfolioBridgeSub are bridge aggregators sending/receiving generic messages
using active bridge transports.

**Dev notes:** \
Shared logic for PortfolioMain and PortfolioSub.
It is perfectly sufficient for your trading application to interface with only the Dexalot L1
and use Dexalot frontend to perform deposit/withdraw operations manually.
If your trading application has a business need to deposit/withdraw more often, then your app
will need to integrate with the PortfolioMain contract in the mainnets as well to fully automate
your flow.
Exchange needs to have DEFAULT_ADMIN_ROLE on this contract.

## Variables

### Public

| Name | Type |
| --- | --- |
| PORTFOLIO_BRIDGE_ROLE | bytes32 |
| TENK | uint256 |
| allowDeposit | bool |
| bridgeParams | mapping(bytes32 &#x3D;&gt; struct IPortfolio.BridgeParams) |
| native | bytes32 |
| portfolioBridge | contract IPortfolioBridge |
| tokenDetailsMap | mapping(bytes32 &#x3D;&gt; struct IPortfolio.TokenDetails) |
| tokenDetailsMapById | mapping(bytes32 &#x3D;&gt; bytes32) |

### Internal

| Name | Type |
| --- | --- |
| chainId | uint32 |
| tokenList | struct EnumerableSetUpgradeable.Bytes32Set |

## Events

### ParameterUpdated

```solidity:no-line-numbers
event ParameterUpdated(bytes32 pair, string _param, uint256 _oldValue, uint256 _newValue)
```

### AddressSet

```solidity:no-line-numbers
event AddressSet(string name, string actionName, address oldAddress, address newAddress)
```

### RoleUpdated

```solidity:no-line-numbers
event RoleUpdated(string name, string actionName, bytes32 updatedRole, address updatedAddress)
```

## Methods

### Public

#### initialize

Initializer function for upgradeable Portfolio

**Dev notes:** \
Grants `DEFAULT_ADMIN_ROLE` to `msg.sender`

```solidity:no-line-numbers
function initialize(bytes32 _native, uint32 _chainId) public virtual
```

##### Arguments

| Name | Type | Description |
| ---- | ---- | ----------- |
| _native | bytes32 | Native token symbol of the network (AVAX on mainnet, ALOT on Dexalot L1) |
| _chainId | uint32 | Chain ID of the network |

#### revokeRole

Revokes an access control role from `_address`

**Dev notes:** \
Only callable by admin. Ensures at least one member remains in `DEFAULT_ADMIN_ROLE` and `PORTFOLIO_BRIDGE_ROLE`.

```solidity:no-line-numbers
function revokeRole(bytes32 _role, address _address) public
```

##### Arguments

| Name | Type | Description |
| ---- | ---- | ----------- |
| _role | bytes32 | Role to be revoked |
| _address | address | Address to revoke the role from |

#### getBridgeFee

Returns the bridge fee for the given bridge provider, destination chain, token, and quantity

**Dev notes:** \
Delegates to `portfolioBridge.getBridgeFee` (includes withdrawal fee on PortfolioSub)

```solidity:no-line-numbers
function getBridgeFee(enum IPortfolioBridge.BridgeProvider _bridge, uint32 _dstChainListOrgChainId, bytes32 _symbol, uint256 _quantity, address _sender, bytes1 _options) public view returns (uint256 bridgeFee)
```

##### Arguments

| Name | Type | Description |
| ---- | ---- | ----------- |
| _bridge | enum IPortfolioBridge.BridgeProvider | Bridge provider enum |
| _dstChainListOrgChainId | uint32 | Destination chain ID |
| _symbol | bytes32 | Symbol of the token |
| _quantity | uint256 | Quantity of the token |
| _sender | address | Sender address |
| _options | bytes1 | Encoded transfer options |

##### Return values

| Name | Type | Description |
| ---- | ---- | ----------- |
| bridgeFee | uint256 | Calculated bridge fee |

### External

#### setPortfolioBridge

Sets the portfolio bridge contract address

**Dev notes:** \
Only callable by admin. Revokes `PORTFOLIO_BRIDGE_ROLE` from the previous bridge and grants it to the new one.

```solidity:no-line-numbers
function setPortfolioBridge(address _portfolioBridge) external
```

##### Arguments

| Name | Type | Description |
| ---- | ---- | ----------- |
| _portfolioBridge | address | New portfolio bridge contract address |

#### getNative

Returns the native token symbol of the chain

```solidity:no-line-numbers
function getNative() external view returns (bytes32)
```

##### Return values

| Name | Type | Description |
| ---- | ---- | ----------- |
| [0] | bytes32 | bytes32 Symbol of the native token |

#### getChainId

Returns the chain ID of the deployed network

```solidity:no-line-numbers
function getChainId() external view returns (uint32)
```

##### Return values

| Name | Type | Description |
| ---- | ---- | ----------- |
| [0] | uint32 | uint32 Chain ID |

#### pause

Pauses both `portfolioBridge` and this contract

**Dev notes:** \
Only callable by admin

```solidity:no-line-numbers
function pause() external
```

#### unpause

Unpauses both `portfolioBridge` and this contract

**Dev notes:** \
Only callable by admin

```solidity:no-line-numbers
function unpause() external
```

#### pauseDeposit

Enables or disables deposit functionality

**Dev notes:** \
Only callable by admin

```solidity:no-line-numbers
function pauseDeposit(bool _depositPause) external
```

##### Arguments

| Name | Type | Description |
| ---- | ---- | ----------- |
| _depositPause | bool | True to pause deposits, false to allow deposits |

#### setBridgeParam

Sets the bridge fee, `gasSwapRatio` per ALOT, and `usedForGasSwap` flag for `_symbol`

**Dev notes:** \
Callable by `DEFAULT_ADMIN_ROLE` or `PORTFOLIO_BRIDGE_ROLE`

```solidity:no-line-numbers
function setBridgeParam(bytes32 _symbol, uint256 _fee, uint256 _gasSwapRatio, bool _usedForGasSwap) external
```

##### Arguments

| Name | Type | Description |
| ---- | ---- | ----------- |
| _symbol | bytes32 | Symbol of the token |
| _fee | uint256 | Bridge fee to set |
| _gasSwapRatio | uint256 | Amount of token to swap per ALOT |
| _usedForGasSwap | bool | Whether the token can be used for gas swaps |

#### removeToken

Removes a token from the portfolio

**Dev notes:** \
Only callable by admin while paused. Ensure no in-flight deposit/withdraw messages exist.

```solidity:no-line-numbers
function removeToken(bytes32 _symbol, uint32 _srcChainId) external virtual
```

##### Arguments

| Name | Type | Description |
| ---- | ---- | ----------- |
| _symbol | bytes32 | Symbol of the token |
| _srcChainId | uint32 | Source chain ID (always local mainnet chain ID for PortfolioMain) |

#### getTokenList

Returns all token symbols registered in the portfolio

```solidity:no-line-numbers
function getTokenList() external view returns (bytes32[])
```

##### Return values

| Name | Type | Description |
| ---- | ---- | ----------- |
| [0] | bytes32[] | bytes32[] Array of token symbols |

#### getTokenDetails

Returns the token details for `_symbol`

**Dev notes:** \
On Dexalot L1 (subnet), `tokenAddress` is always `address(0)` because ERC-20 contracts are not deployed on L1.

```solidity:no-line-numbers
function getTokenDetails(bytes32 _symbol) external view returns (struct IPortfolio.TokenDetails)
```

##### Arguments

| Name | Type | Description |
| ---- | ---- | ----------- |
| _symbol | bytes32 | Symbol of the token |

##### Return values

| Name | Type | Description |
| ---- | ---- | ----------- |
| [0] | struct IPortfolio.TokenDetails | TokenDetails Struct containing decimals, addresses, and chain metadata |

#### getTokenDetailsById

Returns the token details for `_symbolId`

```solidity:no-line-numbers
function getTokenDetailsById(bytes32 _symbolId) external view returns (struct IPortfolio.TokenDetails)
```

##### Arguments

| Name | Type | Description |
| ---- | ---- | ----------- |
| _symbolId | bytes32 | Unique token identifier (`symbol` + `srcChainId`) |

##### Return values

| Name | Type | Description |
| ---- | ---- | ----------- |
| [0] | struct IPortfolio.TokenDetails | TokenDetails Struct containing decimals, addresses, and chain metadata |

#### setL1Decimals

Sets the Dexalot L1 decimals for `_symbol`

**Dev notes:** \
Only callable by admin

```solidity:no-line-numbers
function setL1Decimals(bytes32 _symbol, uint8 _l1Decimals) external
```

##### Arguments

| Name | Type | Description |
| ---- | ---- | ----------- |
| _symbol | bytes32 | Symbol of the token |
| _l1Decimals | uint8 | Decimals of the token on Dexalot L1 |

#### fallback

Rejects calls to non-existent function selectors

```solidity:no-line-numbers
fallback() external payable
```

#### receive

Receives direct native token transfers and routes them to `_handleReceive`

```solidity:no-line-numbers
receive() external payable
```

#### processXFerPayload

Processes an incoming XFER message from the bridge

**Dev notes:** \
Overridden in PortfolioMain and PortfolioSub

```solidity:no-line-numbers
function processXFerPayload(struct IPortfolio.XFER _xfer) external virtual
```

##### Arguments

| Name | Type | Description |
| ---- | ---- | ----------- |
| _xfer | struct IPortfolio.XFER | Cross-chain transfer payload |

#### depositNative

Deposits native tokens into the portfolio

**Dev notes:** \
Overridden in PortfolioMain and PortfolioSub

```solidity:no-line-numbers
function depositNative(address payable _from, enum IPortfolioBridge.BridgeProvider _bridge) external payable virtual
```

##### Arguments

| Name | Type | Description |
| ---- | ---- | ----------- |
| _from | address payable | Address of the depositor |
| _bridge | enum IPortfolioBridge.BridgeProvider | Bridge provider enum |

### Internal

#### _setBridgeParam

Internal helper setting bridge fee and gas swap parameters for `_symbol`

**Dev notes:** \
For ALOT, `gasSwapRatio` is locked to 1:1 (`1e18`) and `usedForGasSwap` is always `true`.

```solidity:no-line-numbers
function _setBridgeParam(bytes32 _symbol, uint256 _fee, uint256 _gasSwapRatio, bool _usedForGasSwap) internal virtual
```

##### Arguments

| Name | Type | Description |
| ---- | ---- | ----------- |
| _symbol | bytes32 | Symbol of the token |
| _fee | uint256 | Bridge fee to set |
| _gasSwapRatio | uint256 | Amount of token to swap per ALOT |
| _usedForGasSwap | bool | Whether the token can be used for gas swaps |

#### _addToken

Internal helper that registers a new token in the portfolio

```solidity:no-line-numbers
function _addToken(struct IPortfolio.TokenDetails _details, uint256, uint256) internal virtual
```

##### Arguments

| Name | Type | Description |
| ---- | ---- | ----------- |
| _details | struct IPortfolio.TokenDetails | Token metadata and configuration |
|  | uint256 |  |
|  | uint256 |  |

#### _removeToken

Internal helper that deletes token state from base portfolio mappings

**Dev notes:** \
Overridden in `PortfolioMain` to validate zero balances/allowances before deletion,
     and called by `PortfolioSub.removeToken` after multi-chain bridge inventory checks.

```solidity:no-line-numbers
function _removeToken(bytes32 _symbol, uint32 _srcChainId) internal virtual
```

##### Arguments

| Name | Type | Description |
| ---- | ---- | ----------- |
| _symbol | bytes32 | Symbol of the token |
| _srcChainId | uint32 | Source chain ID associated with the token entry |

#### _checkNonZero

Reverts if `_addr` is `address(0)`

**Dev notes:** \
Shared helper to avoid repeating `DexalotErrors.ZeroAddress()` across child contracts

```solidity:no-line-numbers
function _checkNonZero(address _addr) internal pure
```

##### Arguments

| Name | Type | Description |
| ---- | ---- | ----------- |
| _addr | address | Address to validate |

#### _handleReceive

Handles incoming native transfers received via `receive()`

**Dev notes:** \
Defaults to calling `depositNative` with the default bridge provider

```solidity:no-line-numbers
function _handleReceive() internal virtual
```

