---
headerDepth: 4
---

# PortfolioMain

**Mainnet Portfolio**

Host-chain custody gateway for deposits into Dexalot L1 and withdrawals back to users&#x27; wallets.

**Dev notes:** \
Locks user deposits on the host chain (wrapping native gas tokens into &#x60;wrappedNative&#x60; when
     &#x60;nativeDepositsRestricted&#x60; is enabled), forwards cross-chain deposit messages through
     &#x60;portfolioBridge&#x60;, and releases funds upon &#x60;Tx.WITHDRAW&#x60; messages from Dexalot L1.
     Uses a Keeper-Driven Vault Buffer model when an external &#x60;IYieldAdapter&#x60; (e.g., BENQI, Aave V3, Aave V4)
     is configured:
     - User deposits remain idle in &#x60;PortfolioMain&#x60; (zero lending-protocol gas or revert surface on deposit)
       until &#x60;KEEPER_ROLE&#x60; / &#x60;DEFAULT_ADMIN_ROLE&#x60; rebalances toward &#x60;yieldStakeBps&#x60;.
     - DESIGN CHOICE (FIFO Idle-First Withdrawal Waterfall): User withdrawals consume idle user reserves
       first (&#x60;_quantity &lt;&#x3D; idle&#x60; settles directly from &#x60;PortfolioMain&#x60; with zero external lending-pool
       calls, zero &#x60;try/catch&#x60; gas cushions, and zero low-gas or flash-loan timing vectors) and invoke
       &#x60;yieldAdapter.onWithdraw&#x60; strictly for any mandatory &#x60;shortfall &#x3D; _quantity - idle&#x60; while keeping
       &#x60;bridgeFeeCollected&#x60; isolated and redeemable only by &#x60;DEFAULT_ADMIN_ROLE&#x60;. During external lending
       market illiquidity (&#x60;poolLiquidity &lt; staked&#x60;), early withdrawals &#x60;&lt;&#x3D; idle&#x60; intentionally consume
       the hot idle buffer while idle replenishment and emergency liquidity rescues are handled
       asynchronously by &#x60;KEEPER_ROLE&#x60; (&#x60;rebalanceYield&#x60;) and &#x60;DEFAULT_ADMIN_ROLE&#x60; (&#x60;setYieldStakeBps(0)&#x60;,
       &#x60;withdrawPrincipalToPortfolio&#x60;), bounded on L1 by &#x60;DelayedTransfers&#x60; and &#x60;AuctionMode&#x60;.
     &#x60;ExchangeMain&#x60; requires &#x60;DEFAULT_ADMIN_ROLE&#x60; on &#x60;PortfolioMain&#x60; to manage token and parameter updates.

## Variables

### Public

| Name | Type |
| --- | --- |
| ON_BEHALF_ROLE | bytes32 |
| VERSION | bytes32 |
| bridgeFeeCollected | mapping(bytes32 &#x3D;&gt; uint256) |
| minDepositMultiplier | uint8 |
| nativeDepositsRestricted | bool |
| tokenMap | mapping(bytes32 &#x3D;&gt; contract IERC20Upgradeable) |
| trustedContracts | mapping(address &#x3D;&gt; bool) |
| trustedContractToIntegrator | mapping(address &#x3D;&gt; string) |
| wrappedNative | bytes32 |
| yieldAdapter | contract IYieldAdapter |

### Internal

| Name | Type |
| --- | --- |
| bannedAccounts | contract IBannedAccounts |

## Modifiers

#### onlyYieldAdapter

```solidity:no-line-numbers
modifier onlyYieldAdapter()
```

## Methods

### Public

#### initialize

Initializes the PortfolioMain contract

```solidity:no-line-numbers
function initialize(bytes32 _native, uint32 _chainId) public
```

##### Arguments

| Name | Type | Description |
| ---- | ---- | ----------- |
| _native | bytes32 | Symbol of the native token |
| _chainId | uint32 | Current chainId of the Portfolio |

#### getNativeBridgeFee

Returns the native bridge fee for the given bridge and default destination chain (Dexalot L1)

**Dev notes:** \
If the user pays the fee, it returns the fee, otherwise returns 0

```solidity:no-line-numbers
function getNativeBridgeFee(enum IPortfolioBridge.BridgeProvider _bridge) public view returns (uint256)
```

##### Arguments

| Name | Type | Description |
| ---- | ---- | ----------- |
| _bridge | enum IPortfolioBridge.BridgeProvider | Enum for bridge type |

##### Return values

| Name | Type | Description |
| ---- | ---- | ----------- |
| [0] | uint256 | uint256  Bridge fee |

#### getMinDepositAmount

Minimum Transaction Amount in deposits

**Dev notes:** \
The user has to have at least 1.9 as much for bridge fee (if set) + any potential gas token swap
For ALOT this will be 1.9 by default, so we are allowing 2 ALOT to be deposited easily

```solidity:no-line-numbers
function getMinDepositAmount(bytes32 _symbol) public view returns (uint256)
```

##### Arguments

| Name | Type | Description |
| ---- | ---- | ----------- |
| _symbol | bytes32 | Symbol of the token |

##### Return values

| Name | Type | Description |
| ---- | ---- | ----------- |
| [0] | uint256 | uint256  Minimum DepositAmount |

### External

#### addToken

Adds the given token to the portfolio

**Dev notes:** \
Only callable by admin.
We don't allow tokens with the same symbols but different addresses.
Native symbol is also added by default with 0 address.

```solidity:no-line-numbers
function addToken(bytes32 _symbol, address _tokenAddress, uint8 _decimals, uint8 _l1Decimals, uint256 _fee, uint256 _gasSwapRatio) external
```

##### Arguments

| Name | Type | Description |
| ---- | ---- | ----------- |
| _symbol | bytes32 | Symbol of the token |
| _tokenAddress | address | Address of the token |
| _decimals | uint8 | Decimals of the token on this chain |
| _l1Decimals | uint8 | Decimals of the token on Dexalot L1 (subnet) |
| _fee | uint256 | Bridge Fee |
| _gasSwapRatio | uint256 | Amount of token to swap per ALOT |

#### getToken

Frontend function to get the ERC20 token

```solidity:no-line-numbers
function getToken(bytes32 _symbol) external view returns (contract IERC20Upgradeable)
```

##### Arguments

| Name | Type | Description |
| ---- | ---- | ----------- |
| _symbol | bytes32 | Symbol of the token |

##### Return values

| Name | Type | Description |
| ---- | ---- | ----------- |
| [0] | contract IERC20Upgradeable | IERC20Upgradeable  ERC20 token |

#### depositNative

Deposits native gas tokens into the portfolio and bridges them to Dexalot L1 (subnet)

**Dev notes:** \
If `nativeDepositsRestricted` is true, wraps the incoming native deposit into `wrappedNative`
         before bridging. Refunds any truncation dust back to `_from`.

```solidity:no-line-numbers
function depositNative(address payable _from, enum IPortfolioBridge.BridgeProvider _bridge) external payable
```

##### Arguments

| Name | Type | Description |
| ---- | ---- | ----------- |
| _from | address payable | Address of the depositor |
| _bridge | enum IPortfolioBridge.BridgeProvider | Enum for bridge type |

#### depositToken

Allows deposits from _from address or privilaged contracts on behalf of a given _from address

**Dev notes:** \
Used by Dexalot's Vesting Contracts.

```solidity:no-line-numbers
function depositToken(address _from, bytes32 _symbol, uint256 _quantity, enum IPortfolioBridge.BridgeProvider _bridge) external payable
```

##### Arguments

| Name | Type | Description |
| ---- | ---- | ----------- |
| _from | address | Address to be credited with the deposit amount |
| _symbol | bytes32 | Symbol of the token |
| _quantity | uint256 | Amount of token to deposit |
| _bridge | enum IPortfolioBridge.BridgeProvider | Enum for bridge type |

#### getDefaultBridgeProvider

Returns the default bridge provider configured on PortfolioBridge

```solidity:no-line-numbers
function getDefaultBridgeProvider() external view returns (enum IPortfolioBridge.BridgeProvider)
```

##### Return values

| Name | Type | Description |
| ---- | ---- | ----------- |
| [0] | enum IPortfolioBridge.BridgeProvider | IPortfolioBridge.BridgeProvider  Default bridge provider enum |

#### setMinDepositMultiplier

Sets the minimum deposit multiplier

**Dev notes:** \
The multiplier entered will always be divided by 10

```solidity:no-line-numbers
function setMinDepositMultiplier(uint8 _minDepositMultiplier) external
```

##### Arguments

| Name | Type | Description |
| ---- | ---- | ----------- |
| _minDepositMultiplier | uint8 | Multiplier for minimum deposits |

#### getMinDepositAmounts

List of Minimum Deposit Amounts

**Dev notes:** \
The user has to have at least 1.9 as much for bridge fee (if set) + any potential gas token swap

```solidity:no-line-numbers
function getMinDepositAmounts() external view returns (bytes32[] tokens, uint256[] amounts)
```

##### Return values

| Name | Type | Description |
| ---- | ---- | ----------- |
| tokens | bytes32[] | Array of registered token symbols |
| amounts | uint256[] | Array of corresponding minimum deposit amounts |

#### setBannedAccounts

Sets banned accounts contract address

```solidity:no-line-numbers
function setBannedAccounts(address _address) external
```

##### Arguments

| Name | Type | Description |
| ---- | ---- | ----------- |
| _address | address | Address of the banned accounts contract |

#### getBannedAccounts

Returns the configured banned accounts contract

```solidity:no-line-numbers
function getBannedAccounts() external view returns (contract IBannedAccounts)
```

##### Return values

| Name | Type | Description |
| ---- | ---- | ----------- |
| [0] | contract IBannedAccounts | IBannedAccounts  Banned accounts contract |

#### processXFerPayload

Processes the message coming from the bridge

**Dev notes:** \
WITHDRAW message is the only message that can be sent to portfolioMain.
Even when the contract is paused, this method is allowed for the messages that
are in flight to complete properly. Pause for upgrade, then wait to make sure no messages are in
flight then upgrade

```solidity:no-line-numbers
function processXFerPayload(struct IPortfolio.XFER _xfer) external
```

##### Arguments

| Name | Type | Description |
| ---- | ---- | ----------- |
| _xfer | struct IPortfolio.XFER | Transfer message |

#### collectBridgeFees

Allows the owner to withdraw the fees collected from the bridge

**Dev notes:** \
Collect fees to pay for the bridge as native token
    Only the owner can call this function

```solidity:no-line-numbers
function collectBridgeFees(bytes32[] _symbols) external
```

##### Arguments

| Name | Type | Description |
| ---- | ---- | ----------- |
| _symbols | bytes32[] | Array of symbols of tokens to withdraw |

#### setWrappedNative

Set the wrapped native token symbol

**Dev notes:** \
Only callable by admin

```solidity:no-line-numbers
function setWrappedNative(bytes32 _wrappedNative) external
```

##### Arguments

| Name | Type | Description |
| ---- | ---- | ----------- |
| _wrappedNative | bytes32 | Symbol of the wrapped native token |

#### setYieldAdapter

Sets or updates the YieldAdapter address

**Dev notes:** \
Only callable by DEFAULT_ADMIN_ROLE. Before replacing an active adapter, admins should
     call `setYieldStakeBps(symbol, 0)` for all staked tokens to revoke ERC-20 allowances,
     harvest accrued interest via `harvestYield`, and withdraw principal via
     `withdrawPrincipalToPortfolio` (enforced by `hasStakedPrincipal()`).

```solidity:no-line-numbers
function setYieldAdapter(address _yieldAdapter) external
```

##### Arguments

| Name | Type | Description |
| ---- | ---- | ----------- |
| _yieldAdapter | address | Address of the YieldAdapter (or address(0) to disable) |

#### setYieldStakeBps

Sets the target yield-staking allocation in basis points for a supported token

**Dev notes:** \
Grants infinite approval (`type(uint256).max`) to `yieldAdapter` when `_yieldStakeBps > 0`
     for non-native tokens (used by `yieldAdapter.rebalanceYield`), or revokes approval to `0`
     when `_yieldStakeBps == 0`.

```solidity:no-line-numbers
function setYieldStakeBps(bytes32 _symbol, uint16 _yieldStakeBps) external
```

##### Arguments

| Name | Type | Description |
| ---- | ---- | ----------- |
| _symbol | bytes32 | Token symbol |
| _yieldStakeBps | uint16 | Target allocation in basis points (`0`–`10000`) |

#### pullNativeForYield

Allows `yieldAdapter` to pull idle native reserves during `rebalanceYield`

**Dev notes:** \
Only callable by the configured `yieldAdapter`

```solidity:no-line-numbers
function pullNativeForYield(uint256 _amount) external
```

##### Arguments

| Name | Type | Description |
| ---- | ---- | ----------- |
| _amount | uint256 | Amount of idle native funds to transfer to `yieldAdapter` |

#### creditYieldToBridgeFees

Receives harvested yield from `yieldAdapter` and credits it to `bridgeFeeCollected`

**Dev notes:** \
Only callable by the configured `yieldAdapter`. Yield can later be withdrawn by admin
     via `collectBridgeFees`.

```solidity:no-line-numbers
function creditYieldToBridgeFees(bytes32 _symbol, uint256 _amount) external payable
```

##### Arguments

| Name | Type | Description |
| ---- | ---- | ----------- |
| _symbol | bytes32 | Symbol of the token (including native) |
| _amount | uint256 | Amount of yield credited |

#### fundBridgeFeeBuffer

Allows `DEFAULT_ADMIN_ROLE` to seed or top up `bridgeFeeCollected[_symbol]` directly

**Dev notes:** \
Pre-funding a tiny reserve buffer (e.g., $1 of USDC or 0.001 native/WETH) on zero-fee
     markets or after `collectBridgeFees` guarantees `bridgeFeeCollected[_symbol] >= dust`
     so users always receive 100% of `_quantity` on terminal lending-pool exits.
     Topped-up funds remain owned by admin and withdrawable anytime via `collectBridgeFees`.

```solidity:no-line-numbers
function fundBridgeFeeBuffer(bytes32 _symbol, uint256 _amount) external payable
```

##### Arguments

| Name | Type | Description |
| ---- | ---- | ----------- |
| _symbol | bytes32 | Symbol of the token (including native) |
| _amount | uint256 | Amount of tokens to add to `bridgeFeeCollected[_symbol]` |

### Internal

#### _handleReceive

Receive function to receive native tokens

**Dev notes:** \
If sender is the yieldAdapter or wrappedNative token, do not process as a deposit
         since it is a withdrawal from the adapter or wrappedNative token

```solidity:no-line-numbers
function _handleReceive() internal
```

#### _addToken

Internal function that implements the token addition

**Dev notes:** \
The token is not added to the PortfolioBridgeMain unlike in the Dexalot L1(subnet)
Sample Token List in PortfolioMain:      * Symbol, SymbolId, Decimals, address, auction mode (43114: Avalanche C-ChainId)      * ALOT ALOT43114 18 0x5FbDB2315678afecb367f032d93F642f64180aa3 0 (Avalanche ALOT)      * AVAX AVAX43114 18 0x0000000000000000000000000000000000000000 0 (Avalanche Native AVAX)      * BTC.b BTC.b43114 8 0x59b670e9fA9D0A427751Af201D676719a970857b 0      * DEG DEG43114 18 0x99bbA657f2BbC93c02D617f8bA121cB8Fc104Acf 2      * LOST LOST43114 18 0x162A433068F51e18b7d13932F27e66a3f99E6890 0      * SLIME SLIME43114 18 0x2B0d36FACD61B71CC05ab8F3D2355ec3631C0dd5 0      * USDC USDC43114 6 0xD5ac451B0c50B9476107823Af206eD814a2e2580 0      * USDt USDt43114 6 0x38a024C0b412B9d1db8BC398140D00F5Af3093D4 0      * @param   _details  Token Details

```solidity:no-line-numbers
function _addToken(struct IPortfolio.TokenDetails _details, uint256 _fee, uint256 _gasSwapRatio) internal
```

##### Arguments

| Name | Type | Description |
| ---- | ---- | ----------- |
| _details | struct IPortfolio.TokenDetails |  |
| _fee | uint256 | Bridge Fee |
| _gasSwapRatio | uint256 | Amount of token to swap per ALOT |

#### _removeToken

Removes the given token from the portfolio. Native token removal is allowed if only the wrapped
         version of the token needs to be supported.

**Dev notes:** \
Only callable by admin when the portfolio is paused. Verifies zero balance and zero staked
         principal in `yieldAdapter` (and revokes any outstanding ERC-20 allowance) before removal.
         Admin should harvest any accrued yield via `yieldAdapter.harvestYield(_symbol)` before
         removing the token or replacing the adapter.
         Always removes the token on this contract's local `chainId`.

```solidity:no-line-numbers
function _removeToken(bytes32 _symbol, uint32 _chainId) internal virtual
```

##### Arguments

| Name | Type | Description |
| ---- | ---- | ----------- |
| _symbol | bytes32 | Symbol of the token |
| _chainId | uint32 | Unused chainId parameter (kept for interface compatibility; uses local `chainId`) |

#### _setBridgeParam

Sets the bridge provider fee & gasSwapRatio per ALOT for the given token and usedForGasSwap flag

**Dev notes:** \
Called by PortfolioSub.initialize() as well as setBridgeParam().
         We can never set a token gasSwapRatio to 0 in the mainnet.
         Because we want users to deposit more than what's going to be swapped out for them to end up
         with a portion of their token in their Dexalot L1(subnet) portfolio after the swap, `gasSwapRatio`
         is updated daily with an offchain app using current market prices (except ALOT which is always 1:1).

```solidity:no-line-numbers
function _setBridgeParam(bytes32 _symbol, uint256 _fee, uint256 _gasSwapRatio, bool _usedForGasSwap) internal
```

##### Arguments

| Name | Type | Description |
| ---- | ---- | ----------- |
| _symbol | bytes32 | Symbol of the token |
| _fee | uint256 | Fee to be set |
| _gasSwapRatio | uint256 | Amount of token to swap per ALOT. Used to control min deposit amount in the mainnet |
| _usedForGasSwap | bool | Unused in mainnet (always overridden to `false`) |

### Private

#### _deposit

Internal helper that validates deposit constraints and bridges the deposit to Dexalot L1

**Dev notes:** \
Leaves net deposited funds safely idle in `PortfolioMain`; periodic staking toward
         `yieldStakeBps` is executed asynchronously by `KEEPER_ROLE` / `DEFAULT_ADMIN_ROLE`
         via `yieldAdapter.rebalanceYield(_symbol)`.

```solidity:no-line-numbers
function _deposit(address _from, bytes32 _symbol, uint256 _quantity, enum IPortfolioBridge.BridgeProvider _bridge, uint8 _fromDecimals, uint8 _toDecimals, uint256 _nativeBridgeFee) private
```

##### Arguments

| Name | Type | Description |
| ---- | ---- | ----------- |
| _from | address | Address credited on Dexalot L1 |
| _symbol | bytes32 | Symbol of the deposited token |
| _quantity | uint256 | Deposit amount in local token decimals |
| _bridge | enum IPortfolioBridge.BridgeProvider | Enum for bridge type |
| _fromDecimals | uint8 | Decimals of the token on this chain |
| _toDecimals | uint8 | Decimals of the token on Dexalot L1 (subnet) |
| _nativeBridgeFee | uint256 | Native fee forwarded to `portfolioBridge` |

#### _ensureLiquidity

Ensures `PortfolioMain` holds sufficient user liquidity for an outgoing withdrawal

**Dev notes:** \
DESIGN CHOICE — Strict FIFO Idle-First Waterfall (No Synchronous Impaired-Pool Pro-Rata):
     Excludes `bridgeFeeCollected[_symbol]` from idle user liquidity and settles withdrawals strictly
     from `idle` first, calling `yieldAdapter.onWithdraw` only for mandatory `shortfall = _quantity - idle`:
     - Idle fast path (`_quantity <= idle`): returns immediately with zero external calls, zero
       `yieldAdapter` SLOADs, and zero exposure to external lending-pool reverts, spot-liquidity
       flash-loan manipulation, or permissionless relayer gas-starvation vectors.
     - Mandatory shortfall path (`_quantity > idle`): calls `yieldAdapter.onWithdraw(tokenAddr, shortfall)`
       directly with full available gas (no `try/catch` or `reserveGas` heuristics). If relayer gas is
       under-provisioned or external pool cash is temporarily below `shortfall`, the transaction reverts
       cleanly so the cross-chain withdrawal message remains unconsumed on the bridge for retry once
       liquidity is restored.
     - Operational impairment management: As a 1:1 custody vault (not a floating-NAV share vault),
       allowing `_quantity <= idle` withdrawals to consume the hot buffer during external pool
       utilization spikes is an intentional trade-off for deterministic cross-chain liveness and
       simplicity. Buffer replenishment and shared-pool liquidity rescues are executed asynchronously
       in dedicated host-chain transactions via `KEEPER_ROLE` (`rebalanceYield`) and `DEFAULT_ADMIN_ROLE`
       (`setYieldStakeBps(0)`, `pause`, `withdrawPrincipalToPortfolio`), paired with Dexalot L1
       `DelayedTransfers` thresholds/volume caps and `AuctionMode`.
     - Rounding-dust reconciliation: reverts with `YieldWithdrawalShortfall` if `shortfall - withdrawn`
       exceeds `UtilsLibrary.maxRoundingDust(decimals)`. Within tolerance, covers the rounding dust from
       `bridgeFeeCollected[_symbol]` first (pre-seedable via `fundBridgeFeeBuffer`) so users receive
       100% payout, deducting only any uncovered remainder from `actualQuantity`.

```solidity:no-line-numbers
function _ensureLiquidity(bytes32 _symbol, uint256 _quantity) private returns (uint256 actualQuantity)
```

##### Arguments

| Name | Type | Description |
| ---- | ---- | ----------- |
| _symbol | bytes32 | Symbol of the token being withdrawn |
| _quantity | uint256 | Requested withdrawal amount |

##### Return values

| Name | Type | Description |
| ---- | ---- | ----------- |
| actualQuantity | uint256 | Effective payout amount after accounting for any uncovered rounding dust |

#### _processOptions

Processes custom withdrawal flags (such as unwrapping `wrappedNative` to native gas tokens)

```solidity:no-line-numbers
function _processOptions(struct IPortfolio.XFER _xfer, uint256 quantity) private returns (bool unwrapToken)
```

##### Arguments

| Name | Type | Description |
| ---- | ---- | ----------- |
| _xfer | struct IPortfolio.XFER | Incoming withdrawal transfer payload |
| quantity | uint256 | Amount of `wrappedNative` to unwrap if `Options.UNWRAP` is set |

##### Return values

| Name | Type | Description |
| ---- | ---- | ----------- |
| unwrapToken | bool | True if `wrappedNative` was unwrapped into native gas tokens |

#### _creditBridgeFees

**Dev notes:** \
Shared helper validating and crediting incoming native or ERC-20 funds to `bridgeFeeCollected[_symbol]`

```solidity:no-line-numbers
function _creditBridgeFees(bytes32 _symbol, uint256 _amount) private
```

##### Arguments

| Name | Type | Description |
| ---- | ---- | ----------- |
| _symbol | bytes32 | Symbol of the token (including native) |
| _amount | uint256 | Amount to transfer in and credit to `bridgeFeeCollected[_symbol]` |

#### _sendNative

Sends native gas tokens to `_to` using a low-level call

```solidity:no-line-numbers
function _sendNative(address _to, uint256 _amount) private
```

##### Arguments

| Name | Type | Description |
| ---- | ---- | ----------- |
| _to | address | Recipient address |
| _amount | uint256 | Amount of native tokens to send |

#### _onlyYieldAdapter

```solidity:no-line-numbers
function _onlyYieldAdapter() private view
```

#### _emitPortfolioEvent

Wrapper for emit event

```solidity:no-line-numbers
function _emitPortfolioEvent(address _trader, bytes32 _symbol, uint256 _quantity, uint256 _feeCharged, enum IPortfolio.Tx transaction) private
```

##### Arguments

| Name | Type | Description |
| ---- | ---- | ----------- |
| _trader | address | Address of the trader |
| _symbol | bytes32 | Symbol of the token |
| _quantity | uint256 | Amount of token used in the transaction |
| _feeCharged | uint256 | Fee charged for the transaction |
| transaction | enum IPortfolio.Tx | Transaction type |

#### _scaleQuantity

Scales a token quantity between `_fromDecimals` and `_toDecimals`

```solidity:no-line-numbers
function _scaleQuantity(uint256 _quantity, uint8 _fromDecimals, uint8 _toDecimals) private pure returns (uint256)
```

##### Arguments

| Name | Type | Description |
| ---- | ---- | ----------- |
| _quantity | uint256 | Amount to scale |
| _fromDecimals | uint8 | Source decimal precision |
| _toDecimals | uint8 | Target decimal precision |

##### Return values

| Name | Type | Description |
| ---- | ---- | ----------- |
| [0] | uint256 | uint256  Scaled token quantity |

