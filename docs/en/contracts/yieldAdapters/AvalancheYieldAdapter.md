---
headerDepth: 4
---

# AvalancheYieldAdapter

**AvalancheYieldAdapter**

Tri-venue per-token yield router integrating Dexalot PortfolioMain on Avalanche C-Chain (43114)
with BENQI (`qiToken` / `qiAVAX`), Aave V3 (`Pool` / `aToken`), and Aave V4 (`Spoke` / `Hub`).

**Dev notes:** \
Inherits all Aave V3 and Aave V4 reserve validation, liquidity queries, supply/withdraw flows, and
Aave V3 incentive claiming (`claimAndSweepRewards`, `claimReward`) from `AaveYieldAdapter` via internal
libraries (`AaveV3Logic` + `AaveV4Logic`, zero extra runtime hop), while adding:
- Direct native `AVAX` (`address(0)`) staking into BENQI `qiAVAX` with zero wrap/unwrap overhead.
- Optional native `AVAX` (`address(0)`) `<->` `WAVAX` auto-wrapping when native `AVAX` is routed to
either Aave V3 (`aAvaWAVAX`) or Aave V4 (`Spoke` / `Hub`), with strict alias protection so `AVAX` and
`WAVAX` can never share the same underlying Aave V3 or Aave V4 position simultaneously.
- BENQI `qiToken` ERC-20 markets and targeted `Comptroller` `QI` + `AVAX` liquidity-mining reward sweeps.

Avalanche C-Chain (43114) Reference Addresses:
- Aave V3 PoolAddressesProvider:  0xa97684ead0e402dC232d5A977953DF7ECBaB3CDb
- BENQI Comptroller (Unitroller): 0x486Af39519B4Dc9a7fCcd318217352830E8AD9b4
- QI Reward Token:                0x8729438EB15e2C8B576fCc6AeCdA6A148776C0F5
- WAVAX:                          0xB31f66AA3C1e785363F0875A1B74E27b85FD66c7

## Variables

### Public

| Name | Type |
| --- | --- |
| comptroller | contract IBenqiComptroller |
| isQiToken | mapping(address &#x3D;&gt; bool) |
| supportedQiTokens | address[] |
| wavax | contract IWrappedToken |

### Private

| Name | Type |
| --- | --- |
| __gap | uint256[50] |

## Events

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
| [0] | uint256 | uint256 Available liquid underlying tokens in the configured venue (0 if unsupported or paused) |

### External

#### setComptroller

Updates the BENQI Comptroller contract used to claim QI and AVAX liquidity mining rewards

**Dev notes:** \
Only callable by `DEFAULT_ADMIN_ROLE`. Setting `address(0)` disables BENQI reward claiming.

```solidity:no-line-numbers
function setComptroller(address _comptroller) external
```

##### Arguments

| Name | Type | Description |
| ---- | ---- | ----------- |
| _comptroller | address | Address of the BENQI Unitroller/Comptroller contract (`address(0)` to disable) |

#### setWavax

Updates the `WAVAX` contract address used when native `AVAX` (`address(0)`) is routed to Aave V3 or Aave V4

**Dev notes:** \
Only callable by `DEFAULT_ADMIN_ROLE`. Enforces on-chain that native `AVAX` (`address(0)`) is NOT currently
routed to `Venue.AAVE_V3` or `Venue.AAVE_V4`.

OPERATIONAL RUNBOOK: NEVER clear (`address(0)`) or change `wavax` while native `AVAX` (`address(0)`) is
routed to `Venue.AAVE_V3` or `Venue.AAVE_V4`, especially when `principalStaked[address(0)] > 0`—`wavax` is
required to redeem from the Pool/Spoke and unwrap back to native AVAX, and changing it mid-route could break
`onWithdraw` or alias checks. Always run `PortfolioMain.setYieldStakeBps(AVAX, 0)`, `harvestYield(AVAX)`,
`withdrawPrincipalToPortfolio(address(0))`, and `disableTokenRoute(address(0))` (or switch to `Venue.BENQI`)
before modifying `wavax`.

```solidity:no-line-numbers
function setWavax(address _wavax) external
```

##### Arguments

| Name | Type | Description |
| ---- | ---- | ----------- |
| _wavax | address | Address of the WAVAX contract (`address(0)` if native AVAX will only use BENQI) |

#### setBenqiMarket

Routes `_underlyingToken` to a BENQI `qiToken` market (`qiAVAX` for `address(0)`)

**Dev notes:** \
Only callable by `DEFAULT_ADMIN_ROLE`. Validates `IQiToken(_qiToken).underlying() == _underlyingToken`
for ERC-20 markets. Switching away from an existing route requires `principalStaked[_underlyingToken] == 0`.

OPERATIONAL RUNBOOK — Migrating an Existing Route to BENQI:
1. Call `PortfolioMain.setYieldStakeBps(symbol, 0)` so idle funds are not re-staked.
2. Always run `harvestYield(symbol)` (and `claimAndSweepRewards` if migrating away from Aave V3) BEFORE
`withdrawPrincipalToPortfolio(_underlyingToken)` -> `setBenqiMarket` so residual yield is not stranded in
an outgoing Aave V3 or non-tokenized Aave V4 reserve.

```solidity:no-line-numbers
function setBenqiMarket(address _underlyingToken, address _qiToken) external
```

##### Arguments

| Name | Type | Description |
| ---- | ---- | ----------- |
| _underlyingToken | address | Underlying ERC-20 address, or `address(0)` for native AVAX |
| _qiToken | address | Address of the corresponding BENQI `qiToken` market |

#### claimAndSweepBenqiRewards

Claims accrued BENQI liquidity mining rewards (QI and AVAX) from `comptroller`
and sweeps them to `_recipient`

**Dev notes:** \
Only callable by `DEFAULT_ADMIN_ROLE`. Rejects sweeping any actively routed underlying
ERC-20 token or protected protocol share token (`aToken` / `qiToken`) as `_qiRewardToken`.

OPERATIONAL RUNBOOK: Call `claimAndSweepBenqiRewards` BEFORE disabling or switching a BENQI route
(`disableTokenRoute` / `setAaveV3Token` / `setAaveV4Market` / `setAaveV4Token`) so `supportedQiTokens`
still includes the market for targeted gas-bounded `claimReward(..., supportedQiTokens)` calls rather
than falling back to Comptroller's global all-markets scan.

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

Returns whether `_token` is an active Aave V3 `aToken` or BENQI `qiToken` share contract

**Dev notes:** \
Prevents `BaseYieldAdapter.sweepToken` and `claimAndSweepBenqiRewards` from extracting staked
Aave V3 `aToken` or BENQI `qiToken` shares.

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
| [0] | bool | bool True if `_token` is a tracked `aToken` or `qiToken` |

#### _supply

Routes a supply of `_amount` of `_token` to its configured venue (`BENQI`, `AAVE_V3`, or `AAVE_V4`)

```solidity:no-line-numbers
function _supply(address _token, uint256 _amount) internal
```

##### Arguments

| Name | Type | Description |
| ---- | ---- | ----------- |
| _token | address | Underlying ERC-20 address, or `address(0)` for native AVAX |
| _amount | uint256 | Amount of underlying asset to supply |

#### _withdraw

Routes a withdrawal of `_amount` of `_token` from its configured venue (`BENQI`, `AAVE_V3`, or `AAVE_V4`)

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

#### _registerRouteShare

**Dev notes:** \
Registers `qiToken` addresses in `supportedQiTokens` and `isQiToken` when enabling `Venue.BENQI`,
or delegates to `AaveYieldAdapter` for `Venue.AAVE_V3` `aToken` tracking.

```solidity:no-line-numbers
function _registerRouteShare(enum AaveYieldAdapter.Venue _venue, address _target) internal
```

##### Arguments

| Name | Type | Description |
| ---- | ---- | ----------- |
| _venue | enum AaveYieldAdapter.Venue | Configured venue |
| _target | address | Configured venue target contract |

#### _unregisterRouteShare

**Dev notes:** \
Removes outgoing `qiToken` addresses from `supportedQiTokens` and `isQiToken` when migrating or
disabling a `Venue.BENQI` route, or delegates to `AaveYieldAdapter` for `Venue.AAVE_V3`.

```solidity:no-line-numbers
function _unregisterRouteShare(enum AaveYieldAdapter.Venue _venue, address _target) internal
```

##### Arguments

| Name | Type | Description |
| ---- | ---- | ----------- |
| _venue | enum AaveYieldAdapter.Venue | Previous venue being replaced or disabled |
| _target | address | Previous venue target contract |

#### _resolveAaveAsset

**Dev notes:** \
Maps `address(0)` (native AVAX) to `address(wavax)` for Aave V3 and Aave V4 markets
(reverts with `InvalidMarketConfiguration` if `wavax` is unset)

```solidity:no-line-numbers
function _resolveAaveAsset(address _token) internal view returns (address)
```

##### Arguments

| Name | Type | Description |
| ---- | ---- | ----------- |
| _token | address | Underlying token address (`address(0)` or ERC-20) |

##### Return values

| Name | Type | Description |
| ---- | ---- | ----------- |
| [0] | address | address ERC-20 reserve asset address used by Aave V3/V4 |

#### _prepareAaveSupplyAsset

**Dev notes:** \
Auto-wraps native AVAX (`address(0)`) into `WAVAX` before supplying to Aave V3 or Aave V4

```solidity:no-line-numbers
function _prepareAaveSupplyAsset(address _token, uint256 _amount) internal returns (address)
```

##### Arguments

| Name | Type | Description |
| ---- | ---- | ----------- |
| _token | address | Underlying token address (`address(0)` or ERC-20) |
| _amount | uint256 | Amount of native AVAX to wrap when `_token == address(0)` |

##### Return values

| Name | Type | Description |
| ---- | ---- | ----------- |
| [0] | address | address ERC-20 token address ready to supply to Aave V3/V4 |

#### _deliverAaveProceeds

**Dev notes:** \
Auto-unwraps `WAVAX` back into native AVAX when `_token == address(0)` and sends to `_recipient`,
or transfers ERC-20 proceeds when `_recipient != address(this)`

```solidity:no-line-numbers
function _deliverAaveProceeds(address _token, address _reserveAsset, uint256 _withdrawn, address _recipient) internal
```

##### Arguments

| Name | Type | Description |
| ---- | ---- | ----------- |
| _token | address | Original underlying token (`address(0)` for native AVAX, or ERC-20) |
| _reserveAsset | address | ERC-20 reserve asset redeemed from Aave (`WAVAX` when `_token == address(0)`) |
| _withdrawn | uint256 | Amount redeemed from Aave |
| _recipient | address | Destination address receiving native AVAX or ERC-20 tokens |

#### _validateNoSharedAssetAlias

**Dev notes:** \
Prevents native AVAX (`address(0)`) and `WAVAX` from simultaneously sharing the same
Aave V3 `aToken` or Aave V4 `(spoke, reserveId)` position, which would alias `getTotalUnderlying`
across separate `principalStaked[address(0)]` and `principalStaked[wavax]` buckets.

```solidity:no-line-numbers
function _validateNoSharedAssetAlias(address _underlyingToken, enum AaveYieldAdapter.Venue _venue, address _target, uint256 _reserveId) internal view
```

##### Arguments

| Name | Type | Description |
| ---- | ---- | ----------- |
| _underlyingToken | address | Token being configured (`address(0)` or ERC-20) |
| _venue | enum AaveYieldAdapter.Venue | Target Aave venue (`AAVE_V3` or `AAVE_V4`) |
| _target | address | Target Aave V3 `aToken` or Aave V4 `ISpoke` address |
| _reserveId | uint256 | Target Aave V4 `reserveId` (`0` for `AAVE_V3`) |

#### _supplyBenqi

Supplies `_amount` of `_token` into a BENQI `qiToken` / `qiAVAX` market and reconciles principal

**Dev notes:** \
Calls `IQiAvax.mint{value: _amount}()` directly for native AVAX (`address(0)`), or approves and mints
ERC-20 `IQiToken` (reverting with `MintFailed(status)` on non-zero Compound/BENQI error code).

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

**Dev notes:** \
Clamps redemption to `balanceOfUnderlying(address(this))`, verifies `redeemUnderlying` returns `0`
(reverting with `RedeemFailed(status)` otherwise), measures actual balance delta received, and transfers
native AVAX or ERC-20 proceeds to `_recipient`. Amounts worth less than one `qiToken` unit are raised to
one unit, because BENQI reverts when the redemption rounds down to zero `qiToken`.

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

