---
headerDepth: 4
---

# PortfolioBridgeMain

**PortfolioBridgeMain**

Bridge aggregator and message relayer for host/mainnet chains using multiple bridge providers
         (currently ICM and LayerZero). Does not custody user funds; holds native gas tokens to pay
         3rd-party bridge delivery fees when users are not configured to pay fees directly.

**Dev notes:** \
Default bridge provider is ICM within the Avalanche ecosystem and LayerZero for external chains,
         and cannot be disabled. PortfolioBridgeSub and PortfolioSub are Dexalot L1 contracts, whereas
         PortfolioBridgeMain can be deployed on any supported EVM chain.
         Flows:
         - DEPOSITS: PortfolioMain &#x3D;&gt; PortfolioBridgeMain &#x3D;&gt; BridgeProvider &#x3D;&gt; PortfolioBridgeSub &#x3D;&gt; PortfolioSub
         - WITHDRAWALS: PortfolioSub &#x3D;&gt; PortfolioBridgeSub &#x3D;&gt; BridgeProvider &#x3D;&gt; PortfolioBridgeMain &#x3D;&gt; PortfolioMain
         - CROSS-CHAIN SWAPS (CCTRADE): MainnetRFQ(Src) &#x3D;&gt; PortfolioBridgeMain(Src) &#x3D;&gt; BridgeProvider &#x3D;&gt; PortfolioBridgeMain(Dst) &#x3D;&gt; MainnetRFQ(Dst)
         PortfolioBridgeMain always sends the ERC20 symbol native to its own network and expects the same back
         (e.g. USDt on Avalanche C-Chain, USDT on Arbitrum).

## Variables

### Public

| Name | Type |
| --- | --- |
| BRIDGE_USER_ROLE | bytes32 |
| BRIDGE_ADMIN_ROLE | bytes32 |
| BRIDGE_PROVIDER_ROLE | bytes32 |
| enabledBridges | mapping(enum IPortfolioBridge.BridgeProvider &#x3D;&gt; contract IBridgeProvider) |
| gasAirdrop | uint256 |
| outNonce | uint64 |
| supportedChainNative | mapping(uint32 &#x3D;&gt; bytes32) |
| userPaysFee | mapping(uint32 &#x3D;&gt; mapping(enum IPortfolioBridge.BridgeProvider &#x3D;&gt; bool)) |
| xChainAllowedDestinations | mapping(bytes32 &#x3D;&gt; mapping(uint32 &#x3D;&gt; bytes32)) |

### Internal

| Name | Type |
| --- | --- |
| __gap | uint256[48] |
| defaultBridgeProvider | enum IPortfolioBridge.BridgeProvider |
| defaultChainId | uint32 |
| mainnetRfq | contract IMainnetRFQ |
| portfolio | contract IPortfolio |
| supportedChains | struct EnumerableMapUpgradeable.UintToUintMap |

### Private

| Name | Type |
| --- | --- |
| SOL_CHAIN_ID | uint32 |
| XCHAIN_XFER_MESSAGE_VERSION | uint8 |

## Events

### RoleUpdated

```solidity:no-line-numbers
event RoleUpdated(string name, string actionName, bytes32 updatedRole, address updatedAddress)
```

### DefaultChainIdUpdated

```solidity:no-line-numbers
event DefaultChainIdUpdated(uint32 destinationChainId)
```

### UserPaysFeeForDestinationUpdated

```solidity:no-line-numbers
event UserPaysFeeForDestinationUpdated(enum IPortfolioBridge.BridgeProvider bridge, uint32 destinationChainId, bool userPaysFee)
```

### GasAirdropFailed

```solidity:no-line-numbers
event GasAirdropFailed(address recipient, uint256 amount)
```

## Methods

### Public

#### VERSION

Returns the contract version.

```solidity:no-line-numbers
function VERSION() public pure virtual returns (bytes32)
```

##### Return values

| Name | Type | Description |
| ---- | ---- | ----------- |
| [0] | bytes32 | bytes32 Semantic version encoded as bytes32 ("5.0.0"). |

#### revokeRole

Revokes a role from an account while enforcing minimum admin and bridge-user invariants.

**Dev notes:** \
Only callable by DEFAULT_ADMIN_ROLE. Prevents revoking the last DEFAULT_ADMIN_ROLE or last BRIDGE_USER_ROLE.

```solidity:no-line-numbers
function revokeRole(bytes32 _role, address _address) public
```

##### Arguments

| Name | Type | Description |
| ---- | ---- | ----------- |
| _role | bytes32 | Role identifier to revoke. |
| _address | address | Account address to revoke the role from. |

#### unpackXFerMessage

Decodes a packed cross-chain payload into an `IPortfolio.XFER` struct and optional target RFQ address.

**Dev notes:** \
Reverts if message type is not `XChainMsgType.XFER`. Appends the 20-byte `rfqAddress` when
         `xfer.transaction == IPortfolio.Tx.CCTRADE`.

```solidity:no-line-numbers
function unpackXFerMessage(bytes _payload) public pure returns (struct IPortfolio.XFER xfer, address rfqAddress)
```

##### Arguments

| Name | Type | Description |
| ---- | ---- | ----------- |
| _payload | bytes | ABI/byte-packed payload received from a bridge provider. |

##### Return values

| Name | Type | Description |
| ---- | ---- | ----------- |
| xfer | struct IPortfolio.XFER | Decoded `IPortfolio.XFER` transfer struct. |
| rfqAddress | address | Target MainnetRFQ address for CCTRADE messages, or address(0) otherwise. |

### External

#### initialize

Initializes the upgradeable PortfolioBridgeMain contract.

**Dev notes:** \
Grants DEFAULT_ADMIN_ROLE to `_owner` and BRIDGE_PROVIDER_ROLE to `_defaultBridgeProviderAddress`,
         and registers `_defaultBridgeProvider` as the default enabled bridge.

```solidity:no-line-numbers
function initialize(enum IPortfolioBridge.BridgeProvider _defaultBridgeProvider, address _defaultBridgeProviderAddress, address _owner) external
```

##### Arguments

| Name | Type | Description |
| ---- | ---- | ----------- |
| _defaultBridgeProvider | enum IPortfolioBridge.BridgeProvider | Default bridge provider enum value. |
| _defaultBridgeProviderAddress | address | Address of the default bridge provider implementation contract. |
| _owner | address | Initial admin address granted DEFAULT_ADMIN_ROLE. |

#### pause

Pauses bridge message sending operations.

**Dev notes:** \
Only callable by an account with BRIDGE_USER_ROLE (e.g. PortfolioMain or MainnetRFQ).

```solidity:no-line-numbers
function pause() external
```

#### unpause

Unpauses bridge message sending operations.

**Dev notes:** \
Only callable by an account with BRIDGE_USER_ROLE (e.g. PortfolioMain or MainnetRFQ).

```solidity:no-line-numbers
function unpause() external
```

#### enableBridgeProvider

Enables or disables a bridge provider implementation.

**Dev notes:** \
Only callable by DEFAULT_ADMIN_ROLE. The default bridge cannot be disabled and can only be
         updated to a new non-zero implementation address while the contract is paused.

```solidity:no-line-numbers
function enableBridgeProvider(enum IPortfolioBridge.BridgeProvider _bridge, address _bridgeProvider) external
```

##### Arguments

| Name | Type | Description |
| ---- | ---- | ----------- |
| _bridge | enum IPortfolioBridge.BridgeProvider | Bridge provider type to enable or disable. |
| _bridgeProvider | address | Address of the bridge provider contract, or address(0) to disable. |

#### removeBridgeProvider

Revokes BRIDGE_PROVIDER_ROLE from a previously disabled or replaced bridge provider contract.

**Dev notes:** \
Only callable by DEFAULT_ADMIN_ROLE. Reverts if `_bridgeProvider` is still active in `enabledBridges`.

```solidity:no-line-numbers
function removeBridgeProvider(enum IPortfolioBridge.BridgeProvider _bridge, address _bridgeProvider) external
```

##### Arguments

| Name | Type | Description |
| ---- | ---- | ----------- |
| _bridge | enum IPortfolioBridge.BridgeProvider | Bridge provider type being removed. |
| _bridgeProvider | address | Address of the old bridge provider contract. |

#### isBridgeProviderEnabled

Checks whether a bridge provider is currently enabled.

```solidity:no-line-numbers
function isBridgeProviderEnabled(enum IPortfolioBridge.BridgeProvider _bridge) external view returns (bool)
```

##### Arguments

| Name | Type | Description |
| ---- | ---- | ----------- |
| _bridge | enum IPortfolioBridge.BridgeProvider | Bridge provider type to query. |

##### Return values

| Name | Type | Description |
| ---- | ---- | ----------- |
| [0] | bool | bool     True if the bridge has a non-zero implementation address, false otherwise. |

#### getDefaultBridgeProvider

Returns the default bridge provider.

```solidity:no-line-numbers
function getDefaultBridgeProvider() external view returns (enum IPortfolioBridge.BridgeProvider)
```

##### Return values

| Name | Type | Description |
| ---- | ---- | ----------- |
| [0] | enum IPortfolioBridge.BridgeProvider | BridgeProvider The default bridge provider enum value. |

#### setDefaultBridgeProvider

Updates the default bridge provider.

**Dev notes:** \
Only callable by DEFAULT_ADMIN_ROLE. The new `_bridge` must already be enabled and differ
         from the current `defaultBridgeProvider`.

```solidity:no-line-numbers
function setDefaultBridgeProvider(enum IPortfolioBridge.BridgeProvider _bridge) external
```

##### Arguments

| Name | Type | Description |
| ---- | ---- | ----------- |
| _bridge | enum IPortfolioBridge.BridgeProvider | New default bridge provider type. |

#### getDefaultDestinationChain

Returns the default destination Chainlist.org chain ID.

```solidity:no-line-numbers
function getDefaultDestinationChain() external view returns (uint32 chainListOrgChainId)
```

##### Return values

| Name | Type | Description |
| ---- | ---- | ----------- |
| chainListOrgChainId | uint32 | Default destination chain ID. |

#### enableXChainSwapDestination

Configures the destination token or remote RFQ address mapping for cross-chain swaps.

**Dev notes:** \
Only callable by DEFAULT_ADMIN_ROLE. Maps `(symbol, dstChainId) => splMintAddress` for Solana
         or `(srcRfqAddress, dstChainId) => dstRfqAddress` for non-CREATE3 EVM RFQ deployments.

```solidity:no-line-numbers
function enableXChainSwapDestination(bytes32 _symbol, uint32 _chainListOrgChainId, bytes32 _tokenAddress) external
```

##### Arguments

| Name | Type | Description |
| ---- | ---- | ----------- |
| _symbol | bytes32 | Token symbol or bytes32-encoded source RFQ address. |
| _chainListOrgChainId | uint32 | Destination Chainlist.org chain ID. |
| _tokenAddress | bytes32 | Destination token/RFQ address as bytes32, or bytes32(0) to disable. |

#### enableSupportedNative

Configures the supported native gas token symbol for a destination chain in cross-chain swaps.

**Dev notes:** \
Only callable by DEFAULT_ADMIN_ROLE.

```solidity:no-line-numbers
function enableSupportedNative(uint32 _chainListOrgChainId, bytes32 _symbol) external
```

##### Arguments

| Name | Type | Description |
| ---- | ---- | ----------- |
| _chainListOrgChainId | uint32 | Destination Chainlist.org chain ID. |
| _symbol | bytes32 | Native token symbol on the destination chain (or bytes32(0) to clear). |

#### setTrustedRemoteAddress

Sets the trusted remote contract address and fee-payer setting for a bridge and destination chain.

**Dev notes:** \
Only callable by DEFAULT_ADMIN_ROLE. Updates `userPaysFee`, `supportedChains` bitmap, and forwards
         the remote configuration to the underlying `IBridgeProvider`.

```solidity:no-line-numbers
function setTrustedRemoteAddress(enum IPortfolioBridge.BridgeProvider _bridge, uint32 _chainListOrgChainId, bytes32 _dstChainIdBridgeAssigned, bytes32 _remoteAddress, bool _userPaysFee) external virtual
```

##### Arguments

| Name | Type | Description |
| ---- | ---- | ----------- |
| _bridge | enum IPortfolioBridge.BridgeProvider | Bridge provider type. |
| _chainListOrgChainId | uint32 | Remote Chainlist.org chain ID. |
| _dstChainIdBridgeAssigned | bytes32 | Bridge-specific destination chain identifier. |
| _remoteAddress | bytes32 | Trusted remote contract address on the destination chain (bytes32). |
| _userPaysFee | bool | True if the user must pay the bridge fee at source, false if Dexalot subsidizes it. |

#### setDefaultDestinationChain

Sets the default destination chain ID for cross-chain communication.

**Dev notes:** \
Only callable by DEFAULT_ADMIN_ROLE. Reverts if `_chainListOrgChainId` is 0.

```solidity:no-line-numbers
function setDefaultDestinationChain(uint32 _chainListOrgChainId) external virtual
```

##### Arguments

| Name | Type | Description |
| ---- | ---- | ----------- |
| _chainListOrgChainId | uint32 | Default destination Chainlist.org chain ID. |

#### setUserPaysFeeForDestination

Sets whether the user pays the bridge fee for a specific bridge and destination chain.

**Dev notes:** \
Only callable by DEFAULT_ADMIN_ROLE.

```solidity:no-line-numbers
function setUserPaysFeeForDestination(enum IPortfolioBridge.BridgeProvider _bridge, uint32 _chainListOrgChainId, bool _userPaysFee) external
```

##### Arguments

| Name | Type | Description |
| ---- | ---- | ----------- |
| _bridge | enum IPortfolioBridge.BridgeProvider | Bridge provider type. |
| _chainListOrgChainId | uint32 | Destination Chainlist.org chain ID. |
| _userPaysFee | bool | True if the user pays the bridge fee, false otherwise. |

#### setPortfolio

Sets the linked Portfolio contract and grants it BRIDGE_USER_ROLE.

**Dev notes:** \
Only callable by DEFAULT_ADMIN_ROLE. Revokes BRIDGE_USER_ROLE from any previously set portfolio
         and invokes `_addNativeToken()`.

```solidity:no-line-numbers
function setPortfolio(address _portfolio) external
```

##### Arguments

| Name | Type | Description |
| ---- | ---- | ----------- |
| _portfolio | address | Address of the Portfolio contract. |

#### setBridgeParam

Forwards bridge fee, gas swap ratio, and gas swap eligibility parameters to Portfolio.

**Dev notes:** \
Only callable by BRIDGE_ADMIN_ROLE.

```solidity:no-line-numbers
function setBridgeParam(bytes32 _symbol, uint256 _fee, uint256 _gasSwapRatio, bool _usedForGasSwap) external
```

##### Arguments

| Name | Type | Description |
| ---- | ---- | ----------- |
| _symbol | bytes32 | Symbol of the token. |
| _fee | uint256 | Bridge fee to set in Portfolio. |
| _gasSwapRatio | uint256 | Amount of token equivalent to 1 ALOT for gas swaps. |
| _usedForGasSwap | bool | True if the token can be used for gas swaps, false otherwise. |

#### getPortfolio

Returns the linked Portfolio contract.

```solidity:no-line-numbers
function getPortfolio() external view returns (contract IPortfolio)
```

##### Return values

| Name | Type | Description |
| ---- | ---- | ----------- |
| [0] | contract IPortfolio | IPortfolio  Linked Portfolio interface instance. |

#### getTokenList

Returns the list of supported token symbols from the linked Portfolio.

```solidity:no-line-numbers
function getTokenList() external view virtual returns (bytes32[])
```

##### Return values

| Name | Type | Description |
| ---- | ---- | ----------- |
| [0] | bytes32[] | bytes32[]  Array of token symbols. |

#### getBridgeFee

Returns the bridge fee charged by `_bridge` for sending a message to `_dstChainListOrgChainId`.

**Dev notes:** \
Fee is denominated in the current chain's native gas token. Unused parameters are kept for
         interface compatibility with `PortfolioBridgeSub.getBridgeFee`.

```solidity:no-line-numbers
function getBridgeFee(enum IPortfolioBridge.BridgeProvider _bridge, uint32 _dstChainListOrgChainId, bytes32, uint256, address, bytes1) external view virtual returns (uint256 bridgeFee)
```

##### Arguments

| Name | Type | Description |
| ---- | ---- | ----------- |
| _bridge | enum IPortfolioBridge.BridgeProvider | Bridge provider type. |
| _dstChainListOrgChainId | uint32 | Destination Chainlist.org chain ID. |
|  | bytes32 |  |
|  | uint256 |  |
|  | address |  |
|  | bytes1 |  |

##### Return values

| Name | Type | Description |
| ---- | ---- | ----------- |
| bridgeFee | uint256 | Bridge delivery fee in native gas token wei. |

#### getSupportedChainIds

Returns the Chainlist.org chain IDs configured for a given bridge provider.

**Dev notes:** \
Entries for chains not supporting `_bridge` are left as 0 in the returned fixed-length array.

```solidity:no-line-numbers
function getSupportedChainIds(enum IPortfolioBridge.BridgeProvider _bridge) external view returns (uint32[] chainIds)
```

##### Arguments

| Name | Type | Description |
| ---- | ---- | ----------- |
| _bridge | enum IPortfolioBridge.BridgeProvider | Bridge provider type. |

##### Return values

| Name | Type | Description |
| ---- | ---- | ----------- |
| chainIds | uint32[] | Array of supported Chainlist.org chain IDs. |

#### sendXChainMessage

Validates and dispatches an outgoing cross-chain XFER message via the specified bridge.

**Dev notes:** \
Only callable by BRIDGE_USER_ROLE when not paused. Validates symbol allowlisting for CCTRADE.

```solidity:no-line-numbers
function sendXChainMessage(uint32 _dstChainListOrgChainId, enum IPortfolioBridge.BridgeProvider _bridge, struct IPortfolio.XFER _xfer, address _userFeePayer) external payable virtual
```

##### Arguments

| Name | Type | Description |
| ---- | ---- | ----------- |
| _dstChainListOrgChainId | uint32 | Destination Chainlist.org chain ID. |
| _bridge | enum IPortfolioBridge.BridgeProvider | Bridge provider type to send through. |
| _xfer | struct IPortfolio.XFER | XFER message struct to send. |
| _userFeePayer | address | Address paying/receiving refunds for the bridge fee, or address(0) if contract-paid. |

#### processPayload

Processes an inbound cross-chain message delivered by an authorized bridge provider on the host chain.

**Dev notes:** \
Only callable by BRIDGE_PROVIDER_ROLE. Deliberately not gated by `whenNotPaused` so in-flight
         messages can settle while paused. Routes CCTRADE to `IMainnetRFQ` and DEPOSIT/WITHDRAW to `IPortfolio`,
         then attempts a best-effort native gas airdrop if requested.

```solidity:no-line-numbers
function processPayload(enum IPortfolioBridge.BridgeProvider _bridge, uint32 _srcChainListOrgChainId, bytes _payload) external virtual
```

##### Arguments

| Name | Type | Description |
| ---- | ---- | ----------- |
| _bridge | enum IPortfolioBridge.BridgeProvider | Bridge provider delivering the message. |
| _srcChainListOrgChainId | uint32 | Source Chainlist.org chain ID. |
| _payload | bytes | Raw byte-packed payload from the bridge. |

#### setGasAirdrop

Sets the native gas amount sent to recipients when `Options.GASAIRDROP` is enabled.

**Dev notes:** \
Only callable by DEFAULT_ADMIN_ROLE.

```solidity:no-line-numbers
function setGasAirdrop(uint256 _gasAirdrop) external
```

##### Arguments

| Name | Type | Description |
| ---- | ---- | ----------- |
| _gasAirdrop | uint256 | Native gas airdrop amount in wei. |

#### refundNative

Withdraws the entire native gas token balance of this contract to `msg.sender`.

**Dev notes:** \
Only callable by DEFAULT_ADMIN_ROLE.

```solidity:no-line-numbers
function refundNative() external
```

#### receive

```solidity:no-line-numbers
receive() external payable
```

#### fallback

```solidity:no-line-numbers
fallback() external payable
```

### Internal

#### _sendXChainMessage

Assigns an outbound nonce, packs the payload, settles bridge fees, and invokes `bridgeContract.sendMessage`.

**Dev notes:** \
Refunds overpaid `msg.value` to `_userFeePayer` (except LayerZero, which handles refunds internally)
         or refunds all `msg.value` when `userPaysFee` is false and pays from contract balance.
         When sending from L1 to mainnet, the native fee is taken from the user in PortfolioSub and then
         the fee is paid by PortfolioBridgeSub in ALOT terms
         using _userFeePayer == address(0) for L1->Mainnet flow specifically

```solidity:no-line-numbers
function _sendXChainMessage(uint32 _dstChainListOrgChainId, enum IPortfolioBridge.BridgeProvider _bridge, struct IPortfolio.XFER _xfer, address _userFeePayer) internal virtual
```

##### Arguments

| Name | Type | Description |
| ---- | ---- | ----------- |
| _dstChainListOrgChainId | uint32 | Destination Chainlist.org chain ID. |
| _bridge | enum IPortfolioBridge.BridgeProvider | Bridge provider type to send through. |
| _xfer | struct IPortfolio.XFER | XFER message struct to send. |
| _userFeePayer | address | Address of the user fee payer, or address(0) when subsidized by the bridge contract. |

#### _processPayloadShared

Unpacks an inbound cross-chain payload, stamps `block.timestamp`, and emits `XChainXFerMessage`.

```solidity:no-line-numbers
function _processPayloadShared(enum IPortfolioBridge.BridgeProvider _bridge, uint32 _srcChainListOrgChainId, bytes _payload) internal returns (struct IPortfolio.XFER xfer, address rfqAddress)
```

##### Arguments

| Name | Type | Description |
| ---- | ---- | ----------- |
| _bridge | enum IPortfolioBridge.BridgeProvider | Bridge provider from which the payload was received. |
| _srcChainListOrgChainId | uint32 | Source Chainlist.org chain ID. |
| _payload | bytes | Raw byte-packed payload from the bridge. |

##### Return values

| Name | Type | Description |
| ---- | ---- | ----------- |
| xfer | struct IPortfolio.XFER | Decoded `IPortfolio.XFER` struct with `timestamp` set to `block.timestamp`. |
| rfqAddress | address | Target MainnetRFQ address if `xfer.transaction == CCTRADE`, else address(0). |

#### _processGasAirdrop

Sends a best-effort, gas-capped native token airdrop to the recipient if `Options.GASAIRDROP` is set.

**Dev notes:** \
Uses a 20,000 gas stipend and emits `GasAirdropFailed` instead of reverting if the transfer fails.

         DESIGN CHOICE (Best-Effort Gas Airdrop):
         - Native gas airdrops are strictly best-effort and intentionally skipped (emitting `GasAirdropFailed`)
           when `gasleft() < 60_000` or if the recipient call reverts/runs out of gas under the 20,000 stipend.
         - Prevents a tight relayer gas budget, gas-griefing fallback, or reverting smart-contract receiver
           from rolling back an already-settled cross-chain withdrawal or `CCTRADE`.

```solidity:no-line-numbers
function _processGasAirdrop(bytes1 options, bytes32 trader) internal
```

##### Arguments

| Name | Type | Description |
| ---- | ---- | ----------- |
| options | bytes1 | First byte of `xfer.customdata` encoding option flags. |
| trader | bytes32 | Bytes32-encoded recipient address. |

#### _addNativeToken

Hook called during `setPortfolio` to register the chain's native token if required by subclasses.

**Dev notes:** \
No-op in `PortfolioBridgeMain`; overridden in `PortfolioBridgeSub` to add the subnet native token.

```solidity:no-line-numbers
function _addNativeToken() internal virtual
```

### Private

#### _packXferMessage

Encodes an `IPortfolio.XFER` struct into a packed cross-chain byte payload.

**Dev notes:** \
Routes to `_packXferMessageSolana` if `_dstChainId == SOL_CHAIN_ID`. Otherwise packs:
         slot0: customdata (18B) | timestamp (4B) | nonce (8B) | transaction (1B) | XChainMsgType.XFER (1B)
         slot1: trader (32B)
         slot2: symbol (32B)
         slot3: quantity (32B)
         slot4: rfqAddress (20B, appended only when transaction == CCTRADE)

```solidity:no-line-numbers
function _packXferMessage(struct IPortfolio.XFER _xfer, uint32 _dstChainId) private view returns (bytes message)
```

##### Arguments

| Name | Type | Description |
| ---- | ---- | ----------- |
| _xfer | struct IPortfolio.XFER | XFER transfer struct to encode. |
| _dstChainId | uint32 | Destination Chainlist.org chain ID. |

##### Return values

| Name | Type | Description |
| ---- | ---- | ----------- |
| message | bytes | Byte-packed cross-chain payload. |

#### _packXferMessageSolana

Encodes an `IPortfolio.XFER` struct into the compact Solana cross-chain payload format.

**Dev notes:** \
Packs:
         slot0: customdata (18B) | timestamp (4B) | nonce (8B) | transaction (1B) | XChainMsgType.XFER_SOLANA (1B)
         slot1: trader (32B)
         slot2: SPL token mint address (32B)
         slot3: quantity (8B, truncated to uint64)

```solidity:no-line-numbers
function _packXferMessageSolana(struct IPortfolio.XFER _xfer) private view returns (bytes message)
```

##### Arguments

| Name | Type | Description |
| ---- | ---- | ----------- |
| _xfer | struct IPortfolio.XFER | XFER transfer struct to encode. |

##### Return values

| Name | Type | Description |
| ---- | ---- | ----------- |
| message | bytes | Byte-packed Solana payload. |

#### _getCrossChainMessageType

Maps an `IPortfolio.Tx` enum value to its corresponding `IBridgeProvider.CrossChainMessageType`.

**Dev notes:** \
Reverts with `InvalidTransactionType` for unsupported transaction types.

```solidity:no-line-numbers
function _getCrossChainMessageType(enum IPortfolio.Tx _transaction) private pure returns (enum IBridgeProvider.CrossChainMessageType)
```

##### Arguments

| Name | Type | Description |
| ---- | ---- | ----------- |
| _transaction | enum IPortfolio.Tx | Portfolio transaction type (`CCTRADE`, `DEPOSIT`, or `WITHDRAW`). |

##### Return values

| Name | Type | Description |
| ---- | ---- | ----------- |
| [0] | enum IBridgeProvider.CrossChainMessageType | IBridgeProvider.CrossChainMessageType Corresponding bridge message type. |

