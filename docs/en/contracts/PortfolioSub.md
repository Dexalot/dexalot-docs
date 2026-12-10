---
headerDepth: 4
---

# PortfolioSub

**Dexalot L1 (previously subnet) Portfolio**

Receives deposit messages from mainnets and sends withdraw requests back to any mainnet.
        Also transfers tokens between traders as their orders get matched.

**Dev notes:** \
Allows only the native token (&quot;ALOT&quot;) to be withdrawn and deposited from/to the L1 wallet. Any other
        token deposit has to be done via PortfolioMain&#x27;s deposit functions that send a message via the bridge.
        When the bridge&#x27;s message receive event is emitted, PortfolioBridgeSub invokes &#x60;processXFerPayload&#x60;.
        All tokens including ALOT (native) can be withdrawn to mainnet using &#x60;withdrawToken&#x60;, which sends
        the funds back to the user&#x27;s wallet on mainnet.
        TradePairs needs to have &#x60;EXECUTOR_ROLE&#x60; on PortfolioSub.
        ******* Gas Abstraction *******
        If a trader deposits an XX token and has 0 ALOT in their Dexalot L1 wallet (Gas Tank), this contract
        calls GasStation to deposit a small amount of ALOT to the user&#x27;s Gas Tank for gas, deducting a tiny
        amount of the XX token transferred (&#x60;autoGas&#x60;). Setting &#x60;usedForGasSwap &#x3D; false&#x60; disables autoGas
        for that token; ALOT can always be used. AutoGas also triggers during normal trading activity if
        the user&#x27;s native balance falls below the threshold (see &#x60;_autoGas&#x60;).

## Struct Types

### AssetEntry

```solidity
struct AssetEntry {
  uint256 total;
  uint256 available;
}
```

## Variables

### Public

| Name | Type |
| --- | --- |
| AUCTION_TRANSFER_ROLE | bytes32 |
| EXECUTOR_ROLE | bytes32 |
| TRUSTED_TRANSFER_ROLE | bytes32 |
| VERSION | bytes32 |
| assets | mapping(address &#x3D;&gt; mapping(bytes32 &#x3D;&gt; struct PortfolioSub.AssetEntry)) |
| feeAddress | address |
| tokenTotals | mapping(bytes32 &#x3D;&gt; uint256) |
| totalNativeBurned | uint256 |

### Private

| Name | Type |
| --- | --- |
| gasStation | contract IGasStation |
| portfolioMinter | contract IPortfolioMinter |
| portfolioSubHelper | contract IPortfolioSubHelper |
| treasury | address |

## Methods

### Public

#### initialize

Initializer for upgradeable PortfolioSub

```solidity:no-line-numbers
function initialize(bytes32 _native, uint32 _chainId) public
```

##### Arguments

| Name | Type | Description |
| ---- | ---- | ----------- |
| _native | bytes32 | Native token symbol of the chain |
| _chainId | uint32 | Chain ID of the chain |

#### removeToken

Removes a token from PortfolioBridgeSub and, if no other source chain shares `_subnetSymbol`,
         removes it from PortfolioSub

**Dev notes:** \
`tokenTotals[_subnetSymbol]` must be 0 before removal. Always pass the source chain ID
         of the token being removed (not the Dexalot L1 chain ID).

```solidity:no-line-numbers
function removeToken(bytes32 _srcChainSymbol, uint32 _srcChainId, bytes32 _subnetSymbol) public
```

##### Arguments

| Name | Type | Description |
| ---- | ---- | ----------- |
| _srcChainSymbol | bytes32 | Source chain symbol of the token |
| _srcChainId | uint32 | Source chain ID of the token to be removed |
| _subnetSymbol | bytes32 | Dexalot L1 (subnet) symbol of the token |

### External

#### addToken

Adds the given token to the portfolio

**Dev notes:** \
Only callable by admin. Native symbol is added by default during initialization.

```solidity:no-line-numbers
function addToken(bytes32 _srcChainSymbol, address _tokenAddress, uint32 _srcChainId, uint8 _decimals, uint8 _l1Decimals, enum ITradePairs.AuctionMode _mode, uint256 _fee, uint256 _gasSwapRatio, bytes32 _subnetSymbol) external
```

##### Arguments

| Name | Type | Description |
| ---- | ---- | ----------- |
| _srcChainSymbol | bytes32 | Source chain symbol of the token |
| _tokenAddress | address | Address of the token on the source chain |
| _srcChainId | uint32 | Source chain ID |
| _decimals | uint8 | Decimals of the token on the source chain |
| _l1Decimals | uint8 | Decimals of the token on Dexalot L1 (subnet) |
| _mode | enum ITradePairs.AuctionMode | Starting auction mode of the token |
| _fee | uint256 | Bridge fee |
| _gasSwapRatio | uint256 | Amount of token to swap per ALOT |
| _subnetSymbol | bytes32 | Dexalot L1 (subnet) symbol of the token |

#### setFeeAddress

Sets the account where trading commissions are collected

**Dev notes:** \
Only callable by admin

```solidity:no-line-numbers
function setFeeAddress(address _feeAddress) external
```

##### Arguments

| Name | Type | Description |
| ---- | ---- | ----------- |
| _feeAddress | address | Address to collect trading fees |

#### setAuctionMode

Sets auction mode for a token

**Dev notes:** \
Only callable by DEFAULT_ADMIN_ROLE or EXECUTOR_ROLE (TradePairs)

```solidity:no-line-numbers
function setAuctionMode(bytes32 _symbol, enum ITradePairs.AuctionMode _mode) external
```

##### Arguments

| Name | Type | Description |
| ---- | ---- | ----------- |
| _symbol | bytes32 | Symbol of the token |
| _mode | enum ITradePairs.AuctionMode | New auction mode |

#### getBalance

Frontend function to show a trader's total and available balance for a token

```solidity:no-line-numbers
function getBalance(address _owner, bytes32 _symbol) external view returns (uint256 total, uint256 available, enum IPortfolioSub.AssetType assetType)
```

##### Arguments

| Name | Type | Description |
| ---- | ---- | ----------- |
| _owner | address | Address of the trader |
| _symbol | bytes32 | Symbol of the token |

##### Return values

| Name | Type | Description |
| ---- | ---- | ----------- |
| total | uint256 | Total balance of the trader |
| available | uint256 | Available balance of the trader |
| assetType | enum IPortfolioSub.AssetType | Type of the token (NONE, NATIVE, or ERC20) |

#### addExecution

Function for TradePairs to transfer tokens between addresses as a result of an execution

**Dev notes:** \
Calculates maker and taker fees via `calculateFeeAmounts` and settles both sides of the trade.

```solidity:no-line-numbers
function addExecution(struct ITradePairs.Execution _execution) external returns (uint256 makerFee, uint256 takerFee)
```

##### Arguments

| Name | Type | Description |
| ---- | ---- | ----------- |
| _execution | struct ITradePairs.Execution | Execution struct |

##### Return values

| Name | Type | Description |
| ---- | ---- | ----------- |
| makerFee | uint256 | Maker fee |
| takerFee | uint256 | Taker fee |

#### processXFerPayload

Processes the message coming from the bridge

**Dev notes:** \
DEPOSIT message is the only message that can be sent to PortfolioSub.
         Allowed even while paused so in-flight bridge messages can complete cleanly.

```solidity:no-line-numbers
function processXFerPayload(struct IPortfolio.XFER _xfer) external
```

##### Arguments

| Name | Type | Description |
| ---- | ---- | ----------- |
| _xfer | struct IPortfolio.XFER | Transfer message |

#### autoGas

Deposits a small amount of gas token (ALOT) to trader's wallet in exchange for a portfolio token

**Dev notes:** \
Only callable by EXECUTOR_ROLE when unpaused

```solidity:no-line-numbers
function autoGas(address _trader, bytes32 _symbol) external
```

##### Arguments

| Name | Type | Description |
| ---- | ---- | ----------- |
| _trader | address | Address of the trader |
| _symbol | bytes32 | Symbol to be used in exchange for gas token |

#### depositNative

Deposits native ALOT from the Dexalot L1 wallet to the portfolio (RemoveGas)

```solidity:no-line-numbers
function depositNative(address payable _from, enum IPortfolioBridge.BridgeProvider) external payable
```

##### Arguments

| Name | Type | Description |
| ---- | ---- | ----------- |
| _from | address payable | Address of the depositor |
|  | enum IPortfolioBridge.BridgeProvider |  |

#### withdrawNative

Withdraws native ALOT from the portfolio into the Dexalot L1 wallet (AddGas)

**Dev notes:** \
Decreases user's ALOT balance and calls PortfolioMinter to mint native ALOT

```solidity:no-line-numbers
function withdrawNative(address payable _to, uint256 _quantity) external
```

##### Arguments

| Name | Type | Description |
| ---- | ---- | ----------- |
| _to | address payable | Address of the withdrawer |
| _quantity | uint256 | Amount of native ALOT to withdraw |

#### withdrawToken

Withdraws token to an EVM destination chain

```solidity:no-line-numbers
function withdrawToken(address _to, bytes32 _symbol, uint256 _quantity, enum IPortfolioBridge.BridgeProvider _bridge, uint32 _dstChainListOrgChainId) external
```

##### Arguments

| Name | Type | Description |
| ---- | ---- | ----------- |
| _to | address | Address of the withdrawer |
| _symbol | bytes32 | Symbol of the token |
| _quantity | uint256 | Amount of the token |
| _bridge | enum IPortfolioBridge.BridgeProvider | Bridge provider enum |
| _dstChainListOrgChainId | uint32 | Destination chain ID |

#### withdrawToken

Withdraws token to any destination chain including options

```solidity:no-line-numbers
function withdrawToken(address _from, bytes32 _to, bytes32 _symbol, uint256 _quantity, enum IPortfolioBridge.BridgeProvider _bridge, uint32 _dstChainListOrgChainId, bytes1 _options) external
```

##### Arguments

| Name | Type | Description |
| ---- | ---- | ----------- |
| _from | address | Source address of the withdrawer |
| _to | bytes32 | Bytes32 destination address of the withdrawer |
| _symbol | bytes32 | Symbol of the token |
| _quantity | uint256 | Amount of the token |
| _bridge | enum IPortfolioBridge.BridgeProvider | Bridge provider enum |
| _dstChainListOrgChainId | uint32 | Destination chain ID |
| _options | bytes1 | Options for the withdrawal transaction |

#### adjustAvailable

Function for TradePairs to adjust available balance as a result of an order update

```solidity:no-line-numbers
function adjustAvailable(enum IPortfolio.Tx _transaction, address _trader, bytes32 _symbol, uint256 _amount) external
```

##### Arguments

| Name | Type | Description |
| ---- | ---- | ----------- |
| _transaction | enum IPortfolio.Tx | Transaction type (`INCREASEAVAIL` or `DECREASEAVAIL`) |
| _trader | address | Address of the trader |
| _symbol | bytes32 | Symbol of the token |
| _amount | uint256 | Amount of the token |

#### checkAvailable

Checks whether `_trader` has at least `_amount` available for `_symbol`

```solidity:no-line-numbers
function checkAvailable(address _trader, bytes32 _symbol, uint256 _amount) external view returns (bytes32 code)
```

##### Arguments

| Name | Type | Description |
| ---- | ---- | ----------- |
| _trader | address | Address of the trader |
| _symbol | bytes32 | Symbol of the token |
| _amount | uint256 | Amount of the token |

##### Return values

| Name | Type | Description |
| ---- | ---- | ----------- |
| code | bytes32 | Empty bytes32 if sufficient, or `"P-AFNE-01"` if insufficient |

#### transferToken

Transfers token from `msg.sender`'s portfolio to `_to`'s portfolio

**Dev notes:** \
Internal portfolio balance transfer (not an ERC20 transfer)

```solidity:no-line-numbers
function transferToken(address _to, bytes32 _symbol, uint256 _quantity) external
```

##### Arguments

| Name | Type | Description |
| ---- | ---- | ----------- |
| _to | address | Address of the receiver |
| _symbol | bytes32 | Symbol of the token |
| _quantity | uint256 | Amount of the token |

#### bulkTransferTokens

Bulk transfers tokens from `_from`'s portfolio to `_to`'s portfolio

**Dev notes:** \
`_from` must be `msg.sender` or `msg.sender` must hold `TRUSTED_TRANSFER_ROLE`

```solidity:no-line-numbers
function bulkTransferTokens(address _from, address _to, bytes32[] _symbols, uint256[] _quantities) external
```

##### Arguments

| Name | Type | Description |
| ---- | ---- | ----------- |
| _from | address | Address of the sender |
| _to | address | Address of the receiver |
| _symbols | bytes32[] | Array of token symbols |
| _quantities | uint256[] | Array of token amounts |

#### getBalances

Returns a trader's balances for registered tokens (optionally paginated by 50)

**Dev notes:** \
Pass `_pageNo == 0` to scan all tokens in a single call. Non-zero balances are packed
         at the front of the returned arrays; trailing entries have `symbols[i] == bytes32(0)`.

```solidity:no-line-numbers
function getBalances(address _owner, uint256 _pageNo) external view returns (bytes32[] symbols, uint256[] total, uint256[] available)
```

##### Arguments

| Name | Type | Description |
| ---- | ---- | ----------- |
| _owner | address | Address of the trader |
| _pageNo | uint256 | 1-based page number (50 tokens per page), or 0 for all tokens |

##### Return values

| Name | Type | Description |
| ---- | ---- | ----------- |
| symbols | bytes32[] | Array of token symbols |
| total | uint256[] | Array of total balances |
| available | uint256[] | Array of available balances |

#### setPortfolioSubHelper

Sets the PortfolioSubHelper (rebate/rate) contract

**Dev notes:** \
Only callable by admin

```solidity:no-line-numbers
function setPortfolioSubHelper(contract IPortfolioSubHelper _portfolioSubHelper) external
```

##### Arguments

| Name | Type | Description |
| ---- | ---- | ----------- |
| _portfolioSubHelper | contract IPortfolioSubHelper | PortfolioSubHelper contract address |

#### getPortfolioSubHelper

Returns the PortfolioSubHelper contract

```solidity:no-line-numbers
function getPortfolioSubHelper() external view returns (contract IPortfolioSubHelper)
```

##### Return values

| Name | Type | Description |
| ---- | ---- | ----------- |
| [0] | contract IPortfolioSubHelper | IPortfolioSubHelper  PortfolioSubHelper contract |

#### getGasStation

Returns the GasStation contract

```solidity:no-line-numbers
function getGasStation() external view returns (contract IGasStation)
```

##### Return values

| Name | Type | Description |
| ---- | ---- | ----------- |
| [0] | contract IGasStation | IGasStation  GasStation contract |

#### setGasStation

Sets the GasStation contract

**Dev notes:** \
Only callable by admin

```solidity:no-line-numbers
function setGasStation(contract IGasStation _gasStation) external
```

##### Arguments

| Name | Type | Description |
| ---- | ---- | ----------- |
| _gasStation | contract IGasStation | GasStation contract address |

#### getTreasury

Returns the treasury wallet address

```solidity:no-line-numbers
function getTreasury() external view returns (address)
```

##### Return values

| Name | Type | Description |
| ---- | ---- | ----------- |
| [0] | address | address  Address of the treasury wallet |

#### setTreasury

Sets the treasury wallet where tokens are collected for autoGas ALOT replenishments

**Dev notes:** \
Only callable by admin

```solidity:no-line-numbers
function setTreasury(address _treasury) external
```

##### Arguments

| Name | Type | Description |
| ---- | ---- | ----------- |
| _treasury | address | Address of the treasury wallet |

#### getPortfolioMinter

Returns the PortfolioMinter contract

```solidity:no-line-numbers
function getPortfolioMinter() external view returns (contract IPortfolioMinter)
```

##### Return values

| Name | Type | Description |
| ---- | ---- | ----------- |
| [0] | contract IPortfolioMinter | IPortfolioMinter  PortfolioMinter contract |

#### setPortfolioMinter

Sets the PortfolioMinter contract

**Dev notes:** \
Only callable by admin

```solidity:no-line-numbers
function setPortfolioMinter(contract IPortfolioMinter _portfolioMinter) external
```

##### Arguments

| Name | Type | Description |
| ---- | ---- | ----------- |
| _portfolioMinter | contract IPortfolioMinter | PortfolioMinter contract address |

### Internal

#### _addToken

Adds the given token to PortfolioSub with address(0) on Dexalot L1 (subnet)

**Dev notes:** \
Overwrites tokenAddress with address(0) and uses local chainId on L1, while forwarding
         the actual source chain address and srcChainId to PortfolioBridgeSub.

```solidity:no-line-numbers
function _addToken(struct IPortfolio.TokenDetails _details, uint256 _fee, uint256 _gasSwapRatio) internal
```

##### Arguments

| Name | Type | Description |
| ---- | ---- | ----------- |
| _details | struct IPortfolio.TokenDetails | Token details |
| _fee | uint256 | Bridge fee |
| _gasSwapRatio | uint256 | Amount of token to swap per ALOT |

#### _setBridgeParam

Sets the bridge provider fee & gasSwapRatio per ALOT for the given token and usedForGasSwap flag

**Dev notes:** \
Requires `gasSwapRatio == 0` when `_usedForGasSwap` is false, and `gasSwapRatio > 0` when true.

```solidity:no-line-numbers
function _setBridgeParam(bytes32 _symbol, uint256 _fee, uint256 _gasSwapRatio, bool _usedForGasSwap) internal
```

##### Arguments

| Name | Type | Description |
| ---- | ---- | ----------- |
| _symbol | bytes32 | Symbol of the token |
| _fee | uint256 | Fee to be set |
| _gasSwapRatio | uint256 | Amount of token to swap per ALOT |
| _usedForGasSwap | bool | Whether the token can be used for gas swaps |

### Private

#### _calculateFeeAmounts

Calculates the maker and taker fees and the collector's cut of the taker fee

**Dev notes:** \
`collectorRate` is capped by `takerRate`, keeping `takerFeeCollectorAmount <= takerFee`.

```solidity:no-line-numbers
function _calculateFeeAmounts(struct ITradePairs.Execution _execution) private view returns (uint256 makerFee, uint256 takerFee, address takerFeeCollector, uint256 takerFeeCollectorAmount)
```

##### Arguments

| Name | Type | Description |
| ---- | ---- | ----------- |
| _execution | struct ITradePairs.Execution | Execution struct |

##### Return values

| Name | Type | Description |
| ---- | ---- | ----------- |
| makerFee | uint256 | Fee charged to the maker |
| takerFee | uint256 | Fee charged to the taker |
| takerFeeCollector | address | Maker earning part of the taker fee, or address(0) |
| takerFeeCollectorAmount | uint256 | Portion of takerFee that goes to takerFeeCollector |

#### _autoGas

Refills a trader's Dexalot L1 wallet (Gas Tank) with native ALOT when balance is low

**Dev notes:** \
Uses the trader's portfolio ALOT first if sufficient; otherwise swaps `_symbol` to treasury
         via GasStation, or grants a one-time airdrop on `Tx.DEPOSIT` if `_trader.balance == 0`.

```solidity:no-line-numbers
function _autoGas(address _trader, bytes32 _symbol, enum IPortfolio.Tx _transaction) private returns (bool tankFull)
```

##### Arguments

| Name | Type | Description |
| ---- | ---- | ----------- |
| _trader | address | Address of the trader |
| _symbol | bytes32 | Symbol of the token |
| _transaction | enum IPortfolio.Tx | Transaction type |

##### Return values

| Name | Type | Description |
| ---- | ---- | ----------- |
| tankFull | bool | True if the trader's Gas Tank is at or above threshold |

#### _withdrawNative

Internal helper that deducts native ALOT from portfolio and mints it to `_to`

```solidity:no-line-numbers
function _withdrawNative(address _to, uint256 _quantity) private
```

##### Arguments

| Name | Type | Description |
| ---- | ---- | ----------- |
| _to | address | Address of the withdrawer |
| _quantity | uint256 | Amount of native ALOT to withdraw |

#### _withdrawToken

Internal withdrawal implementation validating token state, deducting balance/fees, and bridging

```solidity:no-line-numbers
function _withdrawToken(address _from, bytes32 _to, bytes32 _symbol, uint256 _quantity, enum IPortfolioBridge.BridgeProvider _bridge, uint32 _dstChainListOrgChainId, bytes1 _options) private
```

#### _safeIncrease

Increases the balance of the user

**Dev notes:** \
`_feeCharged` is deducted from `_amount` before crediting the user and transferred to fee accounts.
         Increments `tokenTotals[_symbol]` on `Tx.DEPOSIT`.

```solidity:no-line-numbers
function _safeIncrease(address _trader, bytes32 _symbol, uint256 _amount, uint256 _feeCharged, enum IPortfolio.Tx _transaction, address _traderOther, address _feeAddress, uint256 _feeAddressAmount) private
```

##### Arguments

| Name | Type | Description |
| ---- | ---- | ----------- |
| _trader | address | Address of the trader |
| _symbol | bytes32 | Symbol of the token |
| _amount | uint256 | Amount of the token |
| _feeCharged | uint256 | Fee charged for the transaction |
| _transaction | enum IPortfolio.Tx | Transaction type |
| _traderOther | address | Counterparty address involved in the transaction |
| _feeAddress | address | Address to receive a share of `_feeCharged`, or address(0) |
| _feeAddressAmount | uint256 | Portion of `_feeCharged` for `_feeAddress` |

#### _safeDecreaseTotal

Decreases the total balance of the user

**Dev notes:** \
`_feeCharged` is credited to `treasury` (bridge fee) and deducted from `tokenTotals` on `Tx.WITHDRAW`.

```solidity:no-line-numbers
function _safeDecreaseTotal(address _trader, bytes32 _symbol, uint256 _amount, uint256 _feeCharged, enum IPortfolio.Tx _transaction, address _traderOther) private
```

##### Arguments

| Name | Type | Description |
| ---- | ---- | ----------- |
| _trader | address | Address of the trader |
| _symbol | bytes32 | Symbol of the token |
| _amount | uint256 | Amount of the token |
| _feeCharged | uint256 | Fee charged for the transaction |
| _transaction | enum IPortfolio.Tx | Transaction type |
| _traderOther | address | Counterparty address involved in the transaction |

#### _safeDecrease

Decreases both available and total balance of the user

```solidity:no-line-numbers
function _safeDecrease(address _trader, bytes32 _symbol, uint256 _amount, uint256 _feeCharged, enum IPortfolio.Tx _transaction, address _traderOther) private
```

##### Arguments

| Name | Type | Description |
| ---- | ---- | ----------- |
| _trader | address | Address of the trader |
| _symbol | bytes32 | Symbol of the token |
| _amount | uint256 | Amount of the token |
| _feeCharged | uint256 | Fee charged for the transaction |
| _transaction | enum IPortfolio.Tx | Transaction type |
| _traderOther | address | Counterparty address involved in the transaction |

#### _transferToken

Internal balance transfer between two portfolio accounts

```solidity:no-line-numbers
function _transferToken(address _from, address _to, bytes32 _symbol, uint256 _quantity, uint256 _feeCharged, enum IPortfolio.Tx _transaction, bool _decreaseTotalOnly, address _feeAddress, uint256 _feeAddressAmount) private
```

##### Arguments

| Name | Type | Description |
| ---- | ---- | ----------- |
| _from | address | Address of the sender |
| _to | address | Address of the receiver |
| _symbol | bytes32 | Symbol of the token |
| _quantity | uint256 | Amount of the token |
| _feeCharged | uint256 | Fee charged for the transaction |
| _transaction | enum IPortfolio.Tx | Transaction type |
| _decreaseTotalOnly | bool | If true, only total balance is decreased |
| _feeAddress | address | Address to receive a share of the fee, if feeCharged > 0 |
| _feeAddressAmount | uint256 | Portion of the fee `_feeAddress` receives |

#### _transferTokenSingle

Validates and executes a single internal portfolio transfer from `_from` to `_to`

```solidity:no-line-numbers
function _transferTokenSingle(address _from, address _to, bytes32 _symbol, uint256 _quantity) private
```

#### _auctionTransferAllowed

Whether `_sender` may transfer `_symbol` between L1 accounts

**Dev notes:** \
Auction tokens are frozen for account-to-account transfers except for `AUCTION_TRANSFER_ROLE`.

```solidity:no-line-numbers
function _auctionTransferAllowed(bytes32 _symbol, address _sender) private view returns (bool)
```

##### Arguments

| Name | Type | Description |
| ---- | ---- | ----------- |
| _symbol | bytes32 | Symbol of the token |
| _sender | address | Address initiating the transfer |

##### Return values

| Name | Type | Description |
| ---- | ---- | ----------- |
| [0] | bool | bool  True if the transfer is allowed |

#### _safeTransferFee

Credits collected fees to a fee or treasury portfolio account

```solidity:no-line-numbers
function _safeTransferFee(address _to, bytes32 _symbol, uint256 _feeCharged) private
```

##### Arguments

| Name | Type | Description |
| ---- | ---- | ----------- |
| _to | address | Fee or treasury address |
| _symbol | bytes32 | Symbol of the token |
| _feeCharged | uint256 | Fee amount to credit |

#### _getSwapAmount

Returns the amount of token to deduct from user's holding for a given gas amount (in ALOT terms)

```solidity:no-line-numbers
function _getSwapAmount(bytes32 _symbol, uint256 _gasAmount) private view returns (uint256)
```

##### Arguments

| Name | Type | Description |
| ---- | ---- | ----------- |
| _symbol | bytes32 | Symbol of the token |
| _gasAmount | uint256 | Amount of gas to be swapped (in ALOT terms) |

##### Return values

| Name | Type | Description |
| ---- | ---- | ----------- |
| [0] | uint256 | uint256  Amount of the token to be swapped |

#### _setAddress

Shared helper to validate a non-zero address and emit `AddressSet`

```solidity:no-line-numbers
function _setAddress(string _action, address _oldAddr, address _newAddr) private
```

#### _emitPortfolioEvent

Wrapper for emitting `PortfolioUpdated` with cached post-operation balances

```solidity:no-line-numbers
function _emitPortfolioEvent(address _trader, bytes32 _symbol, uint256 _quantity, uint256 _feeCharged, enum IPortfolio.Tx _transaction, address _traderOther) private
```

##### Arguments

| Name | Type | Description |
| ---- | ---- | ----------- |
| _trader | address | Address of the trader |
| _symbol | bytes32 | Symbol of the token |
| _quantity | uint256 | Amount of token used in the transaction |
| _feeCharged | uint256 | Fee charged for the transaction |
| _transaction | enum IPortfolio.Tx | Transaction type |
| _traderOther | address | Counterparty address involved in the transaction |

