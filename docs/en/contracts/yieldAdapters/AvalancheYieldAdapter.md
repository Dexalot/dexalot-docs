---
headerDepth: 4
---

# IQiToken

**IQiToken**

Minimal interface for BENQI ERC-20 lending markets (Compound v2 fork)

## Methods

### External

#### mint

```solidity:no-line-numbers
function mint(uint256 mintAmount) external returns (uint256)
```

#### redeemUnderlying

```solidity:no-line-numbers
function redeemUnderlying(uint256 redeemAmount) external returns (uint256)
```

#### underlying

```solidity:no-line-numbers
function underlying() external view returns (address)
```

#### balanceOfUnderlying

```solidity:no-line-numbers
function balanceOfUnderlying(address owner) external returns (uint256)
```

#### getCash

```solidity:no-line-numbers
function getCash() external view returns (uint256)
```

# IQiAvax

**IQiAvax**

Minimal interface for BENQI&#x27;s native AVAX lending market (&#x60;qiAVAX&#x60;)

## Methods

### External

#### mint

```solidity:no-line-numbers
function mint() external payable
```

# IWAVAX

**IWAVAX**

Minimal WETH9-compatible wrapped native AVAX interface for optional native &lt;-&gt; Aave V4 routing

## Methods

### External

#### deposit

```solidity:no-line-numbers
function deposit() external payable
```

#### withdraw

```solidity:no-line-numbers
function withdraw(uint256 wad) external
```

# AvalancheYieldAdapter

**AvalancheYieldAdapter**

Per-token yield router integrating Dexalot PortfolioMain on Avalanche C-Chain (43114)
        with both BENQI (&#x60;qiToken&#x60; / &#x60;qiAVAX&#x60;) and Aave V4 (&#x60;Spoke&#x60; / &#x60;Hub&#x60;) lending markets.

**Dev notes:** \
Shares all Aave V4 Spoke/Hub reserve validation, liquidity, supply, and withdrawal logic
     with &#x60;AaveV4Adapter&#x60; via the internal &#x60;AaveV4Logic&#x60; library (zero extra runtime hop).

     Avalanche C-Chain (43114) Reference Addresses:
     - BENQI Comptroller (Unitroller): 0x486Af39519B4Dc9a7fCcd318217352830E8AD9b4
     - QI Reward Token:                0x8729438EB15e2C8B576fCc6AeCdA6A148776C0F5
     - WAVAX:                          0xB31f66AA3C1e785363F0875A1B74E27b85FD66c7

## Struct Types

### RouteConfig

Per-token yield routing configuration

```solidity
struct RouteConfig {
  enum AvalancheYieldAdapter.Venue venue;
  address target;
  uint256 reserveId;
}
```

## Enum Types

### Venue

Supported lending venues on Avalanche C-Chain

```solidity
enum Venue {
  NONE,
  BENQI,
  AAVE_V4
}
```

## Variables

### Public

| Name | Type |
| --- | --- |
| VERSION | bytes32 |
| comptroller | contract IBenqiComptroller |
| defaultAaveV4Spoke | contract IAaveV4Spoke |
| isQiToken | mapping(address &#x3D;&gt; bool) |
| supportedQiTokens | address[] |
| tokenRoutes | mapping(address &#x3D;&gt; struct AvalancheYieldAdapter.RouteConfig) |
| wavax | contract IWAVAX |

### Private

| Name | Type |
| --- | --- |
| __gap | uint256[50] |

## Events

### TokenRouteUpdated

Emitted when a token's yield venue, target contract, or Aave V4 reserveId is updated or disabled

```solidity:no-line-numbers
event TokenRouteUpdated(address underlyingToken, enum AvalancheYieldAdapter.Venue venue, address target, uint256 reserveId)
```

### DefaultAaveV4SpokeUpdated

Emitted when the default Aave V4 Spoke address is updated

```solidity:no-line-numbers
event DefaultAaveV4SpokeUpdated(address newDefaultSpoke)
```

### WavaxUpdated

Emitted when the WAVAX contract address is updated

```solidity:no-line-numbers
event WavaxUpdated(address newWavax)
```

## Methods

### Public

#### supportsNative

Whether this adapter natively stakes `address(0)` without requiring PortfolioMain to wrap first

```solidity:no-line-numbers
function supportsNative() public pure returns (bool)
```

##### Return values

| Name | Type | Description |
| ---- | ---- | ----------- |
| [0] | bool | bool Always `true` for AvalancheYieldAdapter |

#### isTokenSupported

Checks whether a yield route (`BENQI` or `AAVE_V4`) is configured for `_token`

```solidity:no-line-numbers
function isTokenSupported(address _token) public view returns (bool)
```

##### Arguments

| Name | Type | Description |
| ---- | ---- | ----------- |
| _token | address | Underlying ERC-20 address, or `address(0)` for native AVAX |

##### Return values

| Name | Type | Description |
| ---- | ---- | ----------- |
| [0] | bool | bool True if `_token` has an active route |

#### getTotalUnderlying

Returns this adapter's total underlying balance (principal + accrued interest) for `_token`

**Dev notes:** \
Non-view because BENQI's `balanceOfUnderlying` accrues interest on-chain;
     off-chain callers can use `callStatic.getTotalUnderlying(_token)` for a zero-gas read.

```solidity:no-line-numbers
function getTotalUnderlying(address _token) public returns (uint256)
```

##### Arguments

| Name | Type | Description |
| ---- | ---- | ----------- |
| _token | address | Underlying ERC-20 address, or `address(0)` for native AVAX |

##### Return values

| Name | Type | Description |
| ---- | ---- | ----------- |
| [0] | uint256 | uint256 Total underlying position in underlying token decimals (0 if unsupported) |

#### getAvailableLiquidity

Returns the unborrowed liquid cash available in the configured lending market for `_token`

```solidity:no-line-numbers
function getAvailableLiquidity(address _token) public view returns (uint256)
```

##### Arguments

| Name | Type | Description |
| ---- | ---- | ----------- |
| _token | address | Underlying ERC-20 address, or `address(0)` for native AVAX |

##### Return values

| Name | Type | Description |
| ---- | ---- | ----------- |
| [0] | uint256 | uint256 Available liquid underlying tokens in the configured venue (0 if unsupported) |

### External

#### initialize

Initializes the AvalancheYieldAdapter proxy

```solidity:no-line-numbers
function initialize(address _portfolioMain, address _defaultAaveV4Spoke, address _wavax) external
```

##### Arguments

| Name | Type | Description |
| ---- | ---- | ----------- |
| _portfolioMain | address | Address of PortfolioMain on Avalanche C-Chain |
| _defaultAaveV4Spoke | address | Optional default Aave V4 Spoke contract (`address(0)` if configured later) |
| _wavax | address | Optional WAVAX contract (`address(0)` if native AVAX will only use BENQI) |

#### setComptroller

Updates the BENQI Comptroller contract used to claim QI and AVAX liquidity mining rewards

**Dev notes:** \
Only callable by `DEFAULT_ADMIN_ROLE`. Setting `address(0)` disables reward claiming.

```solidity:no-line-numbers
function setComptroller(address _comptroller) external
```

##### Arguments

| Name | Type | Description |
| ---- | ---- | ----------- |
| _comptroller | address | Address of the BENQI Unitroller/Comptroller contract |

#### setDefaultAaveV4Spoke

Updates the default Aave V4 Spoke contract used by `setAaveV4Token` and `setAaveV4Market`

**Dev notes:** \
Only callable by `DEFAULT_ADMIN_ROLE`. Reverts on `address(0)`.

```solidity:no-line-numbers
function setDefaultAaveV4Spoke(address _defaultAaveV4Spoke) external
```

##### Arguments

| Name | Type | Description |
| ---- | ---- | ----------- |
| _defaultAaveV4Spoke | address | Address of the default Aave V4 Spoke contract |

#### setWavax

Updates the `WAVAX` contract address used when native `AVAX` (`address(0)`) is routed to Aave V4

**Dev notes:** \
Only callable by `DEFAULT_ADMIN_ROLE`.
     OPERATIONAL RUNBOOK: NEVER clear (`address(0)`) or change `wavax` while native `AVAX` (`address(0)`)
     is routed to `Venue.AAVE_V4` (`tokenRoutes[address(0)].venue == Venue.AAVE_V4`), especially when
     `principalStaked[address(0)] > 0`—doing so causes `_withdrawAaveV4` / `onWithdraw` to revert because
     `wavax` is required to redeem from the Spoke and unwrap back to native AVAX. Always unwind, harvest,
     and `disableTokenRoute(address(0))` (or switch to `Venue.BENQI`) before modifying `wavax`.

```solidity:no-line-numbers
function setWavax(address _wavax) external
```

##### Arguments

| Name | Type | Description |
| ---- | ---- | ----------- |
| _wavax | address | Address of the WAVAX contract (`address(0)` if native AVAX will not use Aave V4) |

#### setBenqiMarket

Routes `_underlyingToken` to a BENQI `qiToken` market (`qiAVAX` for `address(0)`)

**Dev notes:** \
Only callable by `DEFAULT_ADMIN_ROLE`. Switching away from an existing route requires
     `principalStaked[_underlyingToken] == 0`.
     Operational sequence when migrating an existing route: always run `harvestYield` before
     `withdrawPrincipalToPortfolio` -> `setBenqiMarket` so residual yield is not stranded in
     an old/frozen Aave V4 reserve.

```solidity:no-line-numbers
function setBenqiMarket(address _underlyingToken, address _qiToken) external
```

##### Arguments

| Name | Type | Description |
| ---- | ---- | ----------- |
| _underlyingToken | address | Underlying ERC-20 address, or `address(0)` for native AVAX |
| _qiToken | address | Address of the corresponding BENQI `qiToken` market |

#### setAaveV4Market

Routes `_underlyingToken` to an explicit Aave V4 `(_spoke, _reserveId)` market

**Dev notes:** \
Only callable by `DEFAULT_ADMIN_ROLE`. Uses `defaultAaveV4Spoke` if `_spoke == address(0)`.
     Validates the reserve asset and rejects aliasing native `AVAX` (`address(0)`) and `WAVAX`
     onto the same Aave V4 `(spoke, reserveId)` position. Switching away from an existing route
     requires `principalStaked[_underlyingToken] == 0`.
     Operational sequence when migrating an existing route: always run `harvestYield` before
     `withdrawPrincipalToPortfolio` -> `setAaveV4Market` so residual yield is not stranded in
     an old/frozen reserve.

```solidity:no-line-numbers
function setAaveV4Market(address _underlyingToken, address _spoke, uint256 _reserveId) external
```

##### Arguments

| Name | Type | Description |
| ---- | ---- | ----------- |
| _underlyingToken | address | Underlying ERC-20 address, or `address(0)` for native AVAX (auto-wrapped via `wavax`) |
| _spoke | address | Target Aave V4 Spoke address (`address(0)` to use `defaultAaveV4Spoke`) |
| _reserveId | uint256 | Reserve ID on the target Aave V4 Spoke |

#### setAaveV4Token

Convenience helper to route `_underlyingToken` to `defaultAaveV4Spoke` by looking up its `reserveId`

**Dev notes:** \
Only callable by `DEFAULT_ADMIN_ROLE`. Rejects aliasing native `AVAX` (`address(0)`) and `WAVAX`
     onto the same Aave V4 `(spoke, reserveId)` position. Switching away from an existing route
     requires `principalStaked[_underlyingToken] == 0`.
     Operational sequence when migrating an existing route: always run `harvestYield` before
     `withdrawPrincipalToPortfolio` -> `setAaveV4Token` so residual yield is not stranded in
     an old/frozen reserve.

```solidity:no-line-numbers
function setAaveV4Token(address _underlyingToken) external
```

##### Arguments

| Name | Type | Description |
| ---- | ---- | ----------- |
| _underlyingToken | address | Underlying ERC-20 address, or `address(0)` for native AVAX (auto-wrapped via `wavax`) |

#### disableTokenRoute

Disables the active yield route for `_underlyingToken` once `principalStaked` is zero

**Dev notes:** \
Only callable by `DEFAULT_ADMIN_ROLE`. Intentionally checks only `principalStaked[_underlyingToken] == 0`
     (not external protocol balances) so third-party dust donations or impaired/paused markets can never DoS
     route disablement.
     Operational sequence: always run `harvestYield` before `withdrawPrincipalToPortfolio` ->
     `disableTokenRoute` to avoid stranding accrued yield in a non-tokenized Aave V4 reserve that may later
     be frozen.

```solidity:no-line-numbers
function disableTokenRoute(address _underlyingToken) external
```

##### Arguments

| Name | Type | Description |
| ---- | ---- | ----------- |
| _underlyingToken | address | Underlying ERC-20 address, or `address(0)` for native AVAX |

#### claimAndSweepBenqiRewards

Claims accrued BENQI liquidity mining rewards (QI and AVAX) from `comptroller`
        and sweeps them to `_recipient`

**Dev notes:** \
Only callable by `DEFAULT_ADMIN_ROLE`. Rejects sweeping any actively routed underlying
     ERC-20 token or `qiToken` share contract as `_qiRewardToken`.
     OPERATIONAL RUNBOOK: Call `claimAndSweepBenqiRewards` BEFORE disabling or switching a BENQI route
     (`disableTokenRoute` / `setAaveV4Market` / `setAaveV4Token`) so `supportedQiTokens` still includes
     the market for targeted gas-bounded `claimReward(..., supportedQiTokens)` calls rather than falling
     back to Comptroller's global all-markets scan.

```solidity:no-line-numbers
function claimAndSweepBenqiRewards(address _qiRewardToken, address _recipient) external
```

##### Arguments

| Name | Type | Description |
| ---- | ---- | ----------- |
| _qiRewardToken | address | Address of the QI reward ERC-20 token (`address(0)` to sweep only native AVAX rewards) |
| _recipient | address | Destination address receiving the claimed rewards |

### Internal

#### _isProtocolShare

Returns whether `_token` is an active BENQI `qiToken` share contract

**Dev notes:** \
Prevents `BaseYieldAdapter.sweepToken` from extracting staked BENQI shares

```solidity:no-line-numbers
function _isProtocolShare(address _token) internal view returns (bool)
```

##### Arguments

| Name | Type | Description |
| ---- | ---- | ----------- |
| _token | address | Token address to check |

##### Return values

| Name | Type | Description |
| ---- | ---- | ----------- |
| [0] | bool | bool True if `_token` is a tracked `qiToken` |

#### _supply

Routes a supply of `_amount` of `_token` to its configured venue (`BENQI` or `AAVE_V4`)

```solidity:no-line-numbers
function _supply(address _token, uint256 _amount) internal
```

##### Arguments

| Name | Type | Description |
| ---- | ---- | ----------- |
| _token | address | Underlying ERC-20 address, or `address(0)` for native AVAX |
| _amount | uint256 | Amount of underlying asset to supply |

#### _withdraw

Routes a withdrawal of `_amount` of `_token` from its configured venue (`BENQI` or `AAVE_V4`)

```solidity:no-line-numbers
function _withdraw(address _token, uint256 _amount, address _recipient) internal returns (uint256 withdrawn)
```

##### Arguments

| Name | Type | Description |
| ---- | ---- | ----------- |
| _token | address | Underlying ERC-20 address, or `address(0)` for native AVAX |
| _amount | uint256 | Requested underlying amount to withdraw |
| _recipient | address | Address receiving the redeemed funds |

##### Return values

| Name | Type | Description |
| ---- | ---- | ----------- |
| withdrawn | uint256 | Actual underlying amount redeemed |

#### _supplyBenqi

Supplies `_amount` of `_token` into a BENQI `qiToken` / `qiAVAX` market and reconciles principal

```solidity:no-line-numbers
function _supplyBenqi(address _token, address _qiTokenAddr, uint256 _amount) internal
```

##### Arguments

| Name | Type | Description |
| ---- | ---- | ----------- |
| _token | address | Underlying ERC-20 address, or `address(0)` for native AVAX |
| _qiTokenAddr | address | Target BENQI `qiToken` address |
| _amount | uint256 | Amount of underlying asset to supply |

#### _withdrawBenqi

Redeems up to `_amount` of `_token` from a BENQI `qiToken` / `qiAVAX` market and forwards to `_recipient`

```solidity:no-line-numbers
function _withdrawBenqi(address _token, address _qiTokenAddr, uint256 _amount, address _recipient) internal returns (uint256 withdrawn)
```

##### Arguments

| Name | Type | Description |
| ---- | ---- | ----------- |
| _token | address | Underlying ERC-20 address, or `address(0)` for native AVAX |
| _qiTokenAddr | address | Target BENQI `qiToken` address |
| _amount | uint256 | Requested underlying amount to redeem |
| _recipient | address | Address receiving the redeemed funds |

##### Return values

| Name | Type | Description |
| ---- | ---- | ----------- |
| withdrawn | uint256 | Actual underlying amount received from BENQI |

#### _supplyAaveV4

Supplies `_amount` of `_token` into an Aave V4 Spoke reserve and reconciles principal

**Dev notes:** \
Auto-wraps native AVAX (`address(0)`) into `wavax` before supplying to Aave V4

```solidity:no-line-numbers
function _supplyAaveV4(address _token, address _spokeAddr, uint256 _reserveId, uint256 _amount) internal
```

##### Arguments

| Name | Type | Description |
| ---- | ---- | ----------- |
| _token | address | Underlying ERC-20 address, or `address(0)` for native AVAX |
| _spokeAddr | address | Target Aave V4 Spoke address |
| _reserveId | uint256 | Reserve ID on the target Aave V4 Spoke |
| _amount | uint256 | Amount of underlying asset to supply |

#### _withdrawAaveV4

Withdraws up to `_amount` of `_token` from an Aave V4 Spoke reserve and forwards to `_recipient`

**Dev notes:** \
Auto-unwraps `wavax` back into native AVAX when `_token == address(0)`

```solidity:no-line-numbers
function _withdrawAaveV4(address _token, address _spokeAddr, uint256 _reserveId, uint256 _amount, address _recipient) internal returns (uint256 withdrawn)
```

##### Arguments

| Name | Type | Description |
| ---- | ---- | ----------- |
| _token | address | Underlying ERC-20 address, or `address(0)` for native AVAX |
| _spokeAddr | address | Target Aave V4 Spoke address |
| _reserveId | uint256 | Reserve ID on the target Aave V4 Spoke |
| _amount | uint256 | Requested underlying amount to withdraw |
| _recipient | address | Address receiving the redeemed funds |

##### Return values

| Name | Type | Description |
| ---- | ---- | ----------- |
| withdrawn | uint256 | Actual underlying amount withdrawn from Aave V4 |

#### _validateNoSharedAaveV4Alias

**Dev notes:** \
Prevents native AVAX (`address(0)`) and `WAVAX` from sharing the same Aave V4
     `(spoke, reserveId)` position, which would alias `getTotalUnderlying` across
     separate `principalStaked` buckets.

```solidity:no-line-numbers
function _validateNoSharedAaveV4Alias(address _underlyingToken, address _spoke, uint256 _reserveId) internal view
```

##### Arguments

| Name | Type | Description |
| ---- | ---- | ----------- |
| _underlyingToken | address | Token being configured (`address(0)` or ERC-20) |
| _spoke | address | Target Aave V4 Spoke address |
| _reserveId | uint256 | Target Aave V4 reserve ID |

#### _removeSupportedQiToken

**Dev notes:** \
Swap-and-pop helper to remove a `qiToken` from `supportedQiTokens` when disabled or re-routed

```solidity:no-line-numbers
function _removeSupportedQiToken(address _qiToken) internal
```

##### Arguments

| Name | Type | Description |
| ---- | ---- | ----------- |
| _qiToken | address | Address of the `qiToken` to remove from `supportedQiTokens` |

