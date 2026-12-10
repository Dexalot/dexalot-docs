---
headerDepth: 4
---

# PortfolioBridgeSub

**PortfolioBridgeSub**

Bridge aggregator, multi-chain inventory tracker, and message relayer for the Dexalot L1 (subnet).
         Enforces withdrawal volume/threshold limits via &#x60;DelayedTransfers&#x60; and calculates dynamic withdrawal
         bridge fees via &#x60;InventoryManager&#x60;.

**Dev notes:** \
Unlike &#x60;PortfolioBridgeMain&#x60;, &#x60;PortfolioBridgeSub&#x60; maintains per-chain token metadata in
         &#x60;tokenDetailsMapById&#x60; and &#x60;tokenInfoMapBySymbolChainId&#x60;. Inbound host-chain symbols are mapped to a
         standardized Dexalot L1 symbol plus a chain-tagged &#x60;symbolId&#x60; (e.g. &#x60;USDt&#x60; from Avalanche C-Chain -&gt;
         &#x60;symbol &#x3D; USDT&#x60;, &#x60;symbolId &#x3D; USDT43114&#x60;) so liquidity from multiple chains can trade on a unified book
         while tracking per-chain inventory independently. Outbound withdrawals reverse this mapping back to
         the destination chain&#x27;s expected token symbol.

## Variables

### Public

| Name | Type |
| --- | --- |
| DEFAULT_MAX_BRIDGE_FEE_CAP | uint16 |
| TENK | uint256 |
| delayedTransfers | contract IDelayedTransfers |
| inventoryManager | contract IInventoryManager |
| optionsGasCost | mapping(uint256 &#x3D;&gt; uint256) |

### Private

| Name | Type |
| --- | --- |
| bridgeFeeMultipler | mapping(enum IPortfolioBridge.BridgeProvider &#x3D;&gt; uint256) |
| tokenDetailsMapById | mapping(bytes32 &#x3D;&gt; struct IPortfolio.TokenDetails) |
| tokenInfoMapBySymbolChainId | mapping(bytes32 &#x3D;&gt; mapping(uint32 &#x3D;&gt; struct IPortfolioBridgeSub.TokenDestinationInfo)) |
| tokenListById | struct EnumerableSetUpgradeable.Bytes32Set |

## Methods

### Public

#### VERSION

Returns the contract version.

```solidity:no-line-numbers
function VERSION() public pure returns (bytes32)
```

##### Return values

| Name | Type | Description |
| ---- | ---- | ----------- |
| [0] | bytes32 | bytes32 Semantic version encoded as bytes32 ("5.0.0"). |

#### getBridgeFee

Calculates the total withdrawal bridge fee (base gas fee + inventory fee + option surcharges, capped at `maxBridgeFee`).

**Dev notes:** \
Denominated in the withdrawn token's L1 decimals. Returns 0 for bridges other than LZ and ICM.

```solidity:no-line-numbers
function getBridgeFee(enum IPortfolioBridge.BridgeProvider _bridge, uint32 _dstChainListOrgChainId, bytes32 _symbol, uint256 _quantity, address _sender, bytes1 _options) public view returns (uint256 bridgeFee)
```

##### Arguments

| Name | Type | Description |
| ---- | ---- | ----------- |
| _bridge | enum IPortfolioBridge.BridgeProvider | Bridge provider to quote. |
| _dstChainListOrgChainId | uint32 | Destination Chainlist.org chain ID. |
| _symbol | bytes32 | Dexalot L1 (subnet) symbol of the token. |
| _quantity | uint256 | Withdrawal quantity in L1 decimals. |
| _sender | address | Address initiating the withdrawal. |
| _options | bytes1 | Bitmask of custom withdrawal options (`IPortfolio.Options`). |

##### Return values

| Name | Type | Description |
| ---- | ---- | ----------- |
| bridgeFee | uint256 | Total withdrawal bridge fee in `_symbol`. |

### External

#### addToken

Registers a host-chain token mapping in `PortfolioBridgeSub`.

**Dev notes:** \
Callable by BRIDGE_USER_ROLE (PortfolioSub), DEFAULT_ADMIN_ROLE, or `address(this)` (via `_addNativeToken`).
         `_subnetSymbol` must already exist in `PortfolioSub`. Multiple source chains can map to the same
         `_subnetSymbol` using distinct `(srcChainSymbol, srcChainId)` pairs.

```solidity:no-line-numbers
function addToken(bytes32 _srcChainSymbol, address _tokenAddress, uint32 _srcChainId, uint8 _decimals, uint8 _l1Decimals, enum ITradePairs.AuctionMode, bytes32 _subnetSymbol, uint256 _bridgeFee) external
```

##### Arguments

| Name | Type | Description |
| ---- | ---- | ----------- |
| _srcChainSymbol | bytes32 | Token symbol on the source/host chain. |
| _tokenAddress | address | Token contract address on the host chain, or address(0) for native gas tokens. |
| _srcChainId | uint32 | Host chain's Chainlist.org chain ID. |
| _decimals | uint8 | Token decimals on the host chain. |
| _l1Decimals | uint8 | Token decimals on the Dexalot L1 (subnet). |
|  | enum ITradePairs.AuctionMode |  |
| _subnetSymbol | bytes32 | Standardized Dexalot L1 (subnet) symbol shared across chains. |
| _bridgeFee | uint256 | Initial base bridge fee denominated in the token's L1 decimals. |

#### removeToken

Removes a host-chain token mapping from `tokenDetailsMapById` and `tokenInfoMapBySymbolChainId`.

**Dev notes:** \
Callable by BRIDGE_USER_ROLE or DEFAULT_ADMIN_ROLE while paused. Reverts if `InventoryManager`
         still holds non-zero inventory for `symbolId`. The Dexalot L1 native gas token cannot be removed.

```solidity:no-line-numbers
function removeToken(bytes32 _srcChainSymbol, uint32 _srcChainId, bytes32 _subnetSymbol) external returns (bool deleted)
```

##### Arguments

| Name | Type | Description |
| ---- | ---- | ----------- |
| _srcChainSymbol | bytes32 | Token symbol on the source/host chain. |
| _srcChainId | uint32 | Host chain's Chainlist.org chain ID. |
| _subnetSymbol | bytes32 | Dexalot L1 (subnet) symbol of the token. |

##### Return values

| Name | Type | Description |
| ---- | ---- | ----------- |
| deleted | bool | True if the token entry existed and was removed, false otherwise. |

#### setL1Decimals

Updates the Dexalot L1 (subnet) decimals for a registered `symbolId`.

**Dev notes:** \
Only callable by DEFAULT_ADMIN_ROLE.

```solidity:no-line-numbers
function setL1Decimals(bytes32 _symbolId, uint8 _l1Decimals) external
```

##### Arguments

| Name | Type | Description |
| ---- | ---- | ----------- |
| _symbolId | bytes32 | Chain-tagged symbol identifier (`symbol + srcChainId`). |
| _l1Decimals | uint8 | New Dexalot L1 decimals value. |

#### getAllBridgeFees

Returns the withdrawal bridge fees across all supported host chains for a Dexalot L1 token.

**Dev notes:** \
Entries for chains that do not support `_symbol` or `_bridge`, or whose `calculateWithdrawalFee`
         reverts (e.g. insufficient inventory), are left as 0 in the returned arrays.

```solidity:no-line-numbers
function getAllBridgeFees(enum IPortfolioBridge.BridgeProvider _bridge, bytes32 _symbol, uint256 _quantity, address _sender, bytes1 _options) external view returns (uint256[] bridgeFees, uint32[] chainIds)
```

##### Arguments

| Name | Type | Description |
| ---- | ---- | ----------- |
| _bridge | enum IPortfolioBridge.BridgeProvider | Bridge provider to quote. |
| _symbol | bytes32 | Dexalot L1 (subnet) symbol of the token. |
| _quantity | uint256 | Withdrawal amount in L1 decimals. |
| _sender | address | Address initiating the withdrawal. |
| _options | bytes1 | Bitmask of custom withdrawal options (`IPortfolio.Options`). |

##### Return values

| Name | Type | Description |
| ---- | ---- | ----------- |
| bridgeFees | uint256[] | Array of total bridge fees (denominated in `_symbol`) per chain index. |
| chainIds | uint32[] | Array of corresponding Chainlist.org chain IDs per chain index. |

#### setBridgeFees

Sets the base bridge fees for a batch of Dexalot L1 symbols targeting `_dstChainListOrgChainId`.

**Dev notes:** \
Only callable by BRIDGE_ADMIN_ROLE. Reverts if array lengths differ.

```solidity:no-line-numbers
function setBridgeFees(uint32 _dstChainListOrgChainId, bytes32[] _tokens, uint240[] _bridgeFees) external
```

##### Arguments

| Name | Type | Description |
| ---- | ---- | ----------- |
| _dstChainListOrgChainId | uint32 | Destination Chainlist.org chain ID. |
| _tokens | bytes32[] | Array of Dexalot L1 (subnet) token symbols. |
| _bridgeFees | uint240[] | Array of base bridge fees denominated in each token's L1 decimals. |

#### getTokenDetails

Returns the stored `IPortfolio.TokenDetails` metadata for a given `_symbolId`.

**Dev notes:** \
`tokenAddress` reflects the token's address on its host chain (or address(0) for native tokens).

```solidity:no-line-numbers
function getTokenDetails(bytes32 _symbolId) external view returns (struct IPortfolio.TokenDetails)
```

##### Arguments

| Name | Type | Description |
| ---- | ---- | ----------- |
| _symbolId | bytes32 | Chain-tagged symbol identifier (`symbol + srcChainId`). |

##### Return values

| Name | Type | Description |
| ---- | ---- | ----------- |
| [0] | struct IPortfolio.TokenDetails | TokenDetails  Token metadata struct stored in `tokenDetailsMapById`. |

#### getTokenList

Returns all registered `symbolId` entries in `PortfolioBridgeSub`.

```solidity:no-line-numbers
function getTokenList() external view returns (bytes32[])
```

##### Return values

| Name | Type | Description |
| ---- | ---- | ----------- |
| [0] | bytes32[] | bytes32[]  Array of registered `symbolId` values. |

#### sendXChainMessage

Validates rate/volume limits and dispatches an outbound withdrawal XFER message from Dexalot L1.

**Dev notes:** \
Only callable by BRIDGE_USER_ROLE when not paused. Rejects `CCTRADE` messages, updates rolling
         volume via `delayedTransfers.updateVolume`, and queues the transfer in `DelayedTransfers` if
         single-transaction thresholds are exceeded; otherwise dispatches immediately.

```solidity:no-line-numbers
function sendXChainMessage(uint32 _dstChainListOrgChainId, enum IPortfolioBridge.BridgeProvider _bridge, struct IPortfolio.XFER _xfer, address _userFeePayer) external payable virtual
```

##### Arguments

| Name | Type | Description |
| ---- | ---- | ----------- |
| _dstChainListOrgChainId | uint32 | Destination Chainlist.org chain ID. |
| _bridge | enum IPortfolioBridge.BridgeProvider | Bridge provider to send through. |
| _xfer | struct IPortfolio.XFER | XFER withdrawal struct to send. |
| _userFeePayer | address | Address of the user initiating the withdrawal (used for inventory tracking). |

#### setOptionGasCost

Sets the bridge fee surcharge multiplier (in bps of `TENK`) for a withdrawal option flag.

**Dev notes:** \
Only callable by DEFAULT_ADMIN_ROLE.

```solidity:no-line-numbers
function setOptionGasCost(enum IPortfolio.Options _option, uint256 _gasMultiplier) external
```

##### Arguments

| Name | Type | Description |
| ---- | ---- | ----------- |
| _option | enum IPortfolio.Options | Option enum value (`IPortfolio.Options`). |
| _gasMultiplier | uint256 | Surcharge multiplier in basis points (`TENK` = 100%). |

#### processPayload

Processes an inbound cross-chain deposit message delivered by an authorized bridge provider on Dexalot L1.

**Dev notes:** \
Only callable by BRIDGE_PROVIDER_ROLE. Maps the host symbol to `(subnetSymbol, symbolId)`, increments
         inventory for the source chain, and forwards the normalized `XFER` to `PortfolioSub`.

```solidity:no-line-numbers
function processPayload(enum IPortfolioBridge.BridgeProvider _bridge, uint32 _srcChainListOrgChainId, bytes _payload) external
```

##### Arguments

| Name | Type | Description |
| ---- | ---- | ----------- |
| _bridge | enum IPortfolioBridge.BridgeProvider | Bridge provider delivering the message. |
| _srcChainListOrgChainId | uint32 | Source Chainlist.org chain ID. |
| _payload | bytes | Raw byte-packed payload from the bridge. |

#### setDelayedTransfer

Sets the `DelayedTransfers` contract address.

**Dev notes:** \
Only callable by DEFAULT_ADMIN_ROLE.

```solidity:no-line-numbers
function setDelayedTransfer(address _delayedTransfers) external
```

##### Arguments

| Name | Type | Description |
| ---- | ---- | ----------- |
| _delayedTransfers | address | Address of the `IDelayedTransfers` contract. |

#### executeDelayedTransfer

Executes a matured delayed withdrawal after its delay period has elapsed.

**Dev notes:** \
Only callable by BRIDGE_ADMIN_ROLE. Sends the queued transfer over `defaultBridgeProvider`.

```solidity:no-line-numbers
function executeDelayedTransfer(bytes32 _id) external
```

##### Arguments

| Name | Type | Description |
| ---- | ---- | ----------- |
| _id | bytes32 | Unique transfer identifier in `DelayedTransfers`. |

#### setInventoryManager

Sets the `InventoryManager` contract address.

**Dev notes:** \
Only callable by DEFAULT_ADMIN_ROLE.

```solidity:no-line-numbers
function setInventoryManager(address _inventoryManager) external
```

##### Arguments

| Name | Type | Description |
| ---- | ---- | ----------- |
| _inventoryManager | address | Address of the `IInventoryManager` contract. |

#### setBridgeFeeMultipler

Sets the bridge fee discount multiplier (in bps of `TENK`) for a bridge provider.

**Dev notes:** \
Only callable by DEFAULT_ADMIN_ROLE. Reverts if `_multiplier > TENK`. A value of 0 defaults to `TENK` (100%).

```solidity:no-line-numbers
function setBridgeFeeMultipler(enum IPortfolioBridge.BridgeProvider _bridge, uint256 _multiplier) external
```

##### Arguments

| Name | Type | Description |
| ---- | ---- | ----------- |
| _bridge | enum IPortfolioBridge.BridgeProvider | Bridge provider enum value. |
| _multiplier | uint256 | Fee multiplier in basis points (`0` or `TENK` = full base fee). |

#### setMaxBridgeFeeCaps

Sets the maximum bridge fee cap multiplier (in multiples of base `bridgeFee`) per token and destination.

**Dev notes:** \
Only callable by DEFAULT_ADMIN_ROLE. Reverts if array lengths differ.

```solidity:no-line-numbers
function setMaxBridgeFeeCaps(uint32 _dstChainListOrgChainId, bytes32[] _tokens, uint16[] _maxBridgeFeeCaps) external
```

##### Arguments

| Name | Type | Description |
| ---- | ---- | ----------- |
| _dstChainListOrgChainId | uint32 | Destination Chainlist.org chain ID. |
| _tokens | bytes32[] | Array of Dexalot L1 (subnet) token symbols. |
| _maxBridgeFeeCaps | uint16[] | Array of maximum cap multipliers applied to each token's base `bridgeFee`. |

#### truncateQuantity

Truncates the net withdrawal amount (excluding `_bridgeFee`) to the destination host chain's decimals.

**Dev notes:** \
Returns 0 if `_bridgeFee > _quantity`.

```solidity:no-line-numbers
function truncateQuantity(uint32 _dstChainListOrgChainId, bytes32 _subnetSymbol, uint256 _quantity, uint256 _bridgeFee) external view returns (uint256)
```

##### Arguments

| Name | Type | Description |
| ---- | ---- | ----------- |
| _dstChainListOrgChainId | uint32 | Destination Chainlist.org chain ID. |
| _subnetSymbol | bytes32 | Dexalot L1 (subnet) symbol of the token. |
| _quantity | uint256 | Gross withdrawal quantity in L1 decimals. |
| _bridgeFee | uint256 | Bridge fee to preserve untrimmed in L1 decimals. |

##### Return values

| Name | Type | Description |
| ---- | ---- | ----------- |
| [0] | uint256 | uint256                  Truncated gross quantity (`truncatedNet + _bridgeFee`). |

### Internal

#### _addNativeToken

Registers the Dexalot L1 native gas token in `PortfolioBridgeSub` during `setPortfolio`.

**Dev notes:** \
Fetches native token metadata from `PortfolioSub` and invokes `this.addToken` with 0 bridge fee.

```solidity:no-line-numbers
function _addNativeToken() internal
```

#### _sendXChainMessage

Translates the Dexalot L1 symbol to the destination host symbol, sends the message via `super._sendXChainMessage`,
         and updates per-chain inventory accounting.

```solidity:no-line-numbers
function _sendXChainMessage(uint32 _dstChainListOrgChainId, enum IPortfolioBridge.BridgeProvider _bridge, struct IPortfolio.XFER _xfer, address _userFeePayer) internal virtual
```

##### Arguments

| Name | Type | Description |
| ---- | ---- | ----------- |
| _dstChainListOrgChainId | uint32 | Destination Chainlist.org chain ID. |
| _bridge | enum IPortfolioBridge.BridgeProvider | Bridge provider to send through. |
| _xfer | struct IPortfolio.XFER | XFER message struct (with `symbol` initially set to the subnet symbol). |
| _userFeePayer | address | User address associated with the transfer, or address(0) for delayed execution. |

#### _calcBridgeFee

Internal helper that computes the total withdrawal bridge fee for a given bridge, destination, and options.

**Dev notes:** \
Combines discounted base bridge fee, `InventoryManager` fee (computed if `_inventoryFee == 0`),
         and per-bit option surcharges, clamped to `tokenInfo.bridgeFee * tokenInfo.maxBridgeFeeCap`.

```solidity:no-line-numbers
function _calcBridgeFee(struct IPortfolioBridgeSub.XferShort _withdrawal, enum IPortfolioBridge.BridgeProvider _bridge, uint32 _dstChainListOrgChainId, uint256 _inventoryFee, bytes1 _options) internal view returns (uint256)
```

##### Arguments

| Name | Type | Description |
| ---- | ---- | ----------- |
| _withdrawal | struct IPortfolioBridgeSub.XferShort | `XferShort` withdrawal details struct. |
| _bridge | enum IPortfolioBridge.BridgeProvider | Bridge provider to quote. |
| _dstChainListOrgChainId | uint32 | Destination Chainlist.org chain ID. |
| _inventoryFee | uint256 | Precomputed inventory fee, or 0 to query `inventoryManager.calculateWithdrawalFee`. |
| _options | bytes1 | Bitmask of custom withdrawal options (`IPortfolio.Options`). |

##### Return values

| Name | Type | Description |
| ---- | ---- | ----------- |
| [0] | uint256 | uint256                  Total calculated withdrawal bridge fee. |

### Private

#### _getDestChainSymbol

Resolves the host-chain destination symbol and `symbolId` for a Dexalot L1 symbol and target chain.

**Dev notes:** \
Reverts with `TokenNotSupported` if `_subnetSymbol` is not mapped for `_dstChainListOrgChainId`.

```solidity:no-line-numbers
function _getDestChainSymbol(uint32 _dstChainListOrgChainId, bytes32 _subnetSymbol) private view returns (bytes32 dstSymbol, bytes32 dstSymbolId)
```

##### Arguments

| Name | Type | Description |
| ---- | ---- | ----------- |
| _dstChainListOrgChainId | uint32 | Destination Chainlist.org chain ID. |
| _subnetSymbol | bytes32 | Dexalot L1 (subnet) symbol of the token. |

##### Return values

| Name | Type | Description |
| ---- | ---- | ----------- |
| dstSymbol | bytes32 | Token symbol expected by the destination host chain. |
| dstSymbolId | bytes32 | Chain-tagged `symbolId` used for inventory accounting. |

#### _getSymbolMappings

Resolves the Dexalot L1 (subnet) symbol and `symbolId` from a source chain ID and host symbol.

**Dev notes:** \
Reverts with `TokenNotSupported` if the resulting `symbolId` is not registered.

```solidity:no-line-numbers
function _getSymbolMappings(uint32 _chainListOrgChainId, bytes32 _symbol) private view returns (bytes32 subnetSymbol, bytes32 symbolId)
```

##### Arguments

| Name | Type | Description |
| ---- | ---- | ----------- |
| _chainListOrgChainId | uint32 | Source Chainlist.org chain ID. |
| _symbol | bytes32 | Token symbol from the source host chain. |

##### Return values

| Name | Type | Description |
| ---- | ---- | ----------- |
| subnetSymbol | bytes32 | Standardized Dexalot L1 (subnet) symbol. |
| symbolId | bytes32 | Chain-tagged `symbolId` (`_symbol + _chainListOrgChainId`). |

#### _updateInventoryBySource

Increments or decrements multi-chain inventory in `InventoryManager` for deposits and withdrawals.

```solidity:no-line-numbers
function _updateInventoryBySource(bytes32 _subnetSymbol, struct IPortfolio.XFER _xfer, address _from) private
```

##### Arguments

| Name | Type | Description |
| ---- | ---- | ----------- |
| _subnetSymbol | bytes32 | Dexalot L1 (subnet) symbol of the token. |
| _xfer | struct IPortfolio.XFER | XFER struct whose `symbol` field holds the chain-tagged `symbolId`. |
| _from | address | Trader/sender address passed to `InventoryManager`. |

