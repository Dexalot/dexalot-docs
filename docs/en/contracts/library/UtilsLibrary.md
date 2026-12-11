---
headerDepth: 4
---

# UtilsLibrary

**Common utility functions used across Dexalot's smart contracts.**

**Dev notes:** \
This library provides a set of simple, pure functions to be used in other contracts.

## Enum Types

### NativeTransferError

```solidity
enum NativeTransferError {
  DEFAULT,
  NATIVE_REFUND_FAILED,
  FEE_REFUND_FAILED,
  FEE_REFUND_FAILED_2
}
```

## Methods

### Internal

#### decimalsOk

Checks the validity of price and quantity given the evm and display decimals.

```solidity:no-line-numbers
function decimalsOk(uint256 _value, uint8 _decimals, uint8 _displayDecimals) internal pure returns (bool)
```

##### Arguments

| Name | Type | Description |
| ---- | ---- | ----------- |
| _value | uint256 | price or quantity |
| _decimals | uint8 | evm decimals |
| _displayDecimals | uint8 | base or quote display decimals |

##### Return values

| Name | Type | Description |
| ---- | ---- | ----------- |
| [0] | bool | bool  true if ok |

#### getRemainingQuantity

Returns the remaining quantity for an Order struct.

```solidity:no-line-numbers
function getRemainingQuantity(uint256 _quantity, uint256 _quantityFilled) internal pure returns (uint256)
```

##### Arguments

| Name | Type | Description |
| ---- | ---- | ----------- |
| _quantity | uint256 | original order quantity |
| _quantityFilled | uint256 | filled quantity |

##### Return values

| Name | Type | Description |
| ---- | ---- | ----------- |
| [0] | uint256 | uint256  remaining quantity |

#### getOutgoingDetails

Returns the outgoing token symbol & amount based on the side of the order

```solidity:no-line-numbers
function getOutgoingDetails(enum ITradePairs.Side _orderSide, bytes32 _quoteSymbol, bytes32 _baseSymbol, uint8 _baseDecimals, uint256 _price, uint256 _quantity) internal pure returns (bytes32 outSymbol, uint256 outAmount)
```

##### Arguments

| Name | Type | Description |
| ---- | ---- | ----------- |
| _orderSide | enum ITradePairs.Side | order Side |
| _quoteSymbol | bytes32 | quote Symbol |
| _baseSymbol | bytes32 | base Symbol |
| _baseDecimals | uint8 | base Token decimals of the trading pair |
| _price | uint256 | price |
| _quantity | uint256 | quantity |

##### Return values

| Name | Type | Description |
| ---- | ---- | ----------- |
| outSymbol | bytes32 | outgoing token symbol |
| outAmount | uint256 | outgoing Amount |

#### uint256ToAddress

Converts a uint256 value to an address

```solidity:no-line-numbers
function uint256ToAddress(uint256 _addressAs256) internal pure returns (address)
```

##### Arguments

| Name | Type | Description |
| ---- | ---- | ----------- |
| _addressAs256 | uint256 | uint256 data to be converted |

##### Return values

| Name | Type | Description |
| ---- | ---- | ----------- |
| [0] | address | address  converted address representation |

#### addressToUint256

Converts an address to uint256 value

```solidity:no-line-numbers
function addressToUint256(address _address) internal pure returns (uint256)
```

##### Arguments

| Name | Type | Description |
| ---- | ---- | ----------- |
| _address | address | address data to be converted |

##### Return values

| Name | Type | Description |
| ---- | ---- | ----------- |
| [0] | uint256 | uint256  converted address representation |

#### canCancel

Checks if the order is cancelable.

**Dev notes:** \
For an order _quantityFilled < _quantity and its status should be PARTIAL or NEW
                to be eligible for cancelation

```solidity:no-line-numbers
function canCancel(uint256 _quantity, uint256 _quantityFilled, enum ITradePairs.Status _orderStatus) internal pure returns (bool)
```

##### Arguments

| Name | Type | Description |
| ---- | ---- | ----------- |
| _quantity | uint256 | quantity of the order |
| _quantityFilled | uint256 | quantityFilled of the order |
| _orderStatus | enum ITradePairs.Status | status of the order |

##### Return values

| Name | Type | Description |
| ---- | ---- | ----------- |
| [0] | bool | bool  true if cancelable |

#### floor

Round down a unit256 value.  Used for the fees to avoid dust.

```solidity:no-line-numbers
function floor(uint256 _a, uint256 _m) internal pure returns (uint256)
```

##### Arguments

| Name | Type | Description |
| ---- | ---- | ----------- |
| _a | uint256 | number to round down |
| _m | uint256 | number of digits from the right to round down |

##### Return values

| Name | Type | Description |
| ---- | ---- | ----------- |
| [0] | uint256 | uint256  rounded down value |

#### getFee

Returns the commission to be paid.

```solidity:no-line-numbers
function getFee(uint256 _amount, uint256 _rate) internal pure returns (uint256)
```

##### Arguments

| Name | Type | Description |
| ---- | ---- | ----------- |
| _amount | uint256 | token quantity being swapped |
| _rate | uint256 | maker or taker rate to be applied to the _amount. It is expected NOT in bps (1/10000) BUT in  1/1000. PortfolioSubHelper.getRates mutliplies the rates by 10 before calling this function. certain admin or contracted market makers have 0 rates.(no minimum applies) |

##### Return values

| Name | Type | Description |
| ---- | ---- | ----------- |
| [0] | uint256 | uint256  fee to be paid, at least 1 automic unit for regular users |

#### min

Returns the minimum of the two uint256 arguments

```solidity:no-line-numbers
function min(uint256 _a, uint256 _b) internal pure returns (uint256)
```

##### Arguments

| Name | Type | Description |
| ---- | ---- | ----------- |
| _a | uint256 | A |
| _b | uint256 | B |

##### Return values

| Name | Type | Description |
| ---- | ---- | ----------- |
| [0] | uint256 | uint256  Min of a and b |

#### max

```solidity:no-line-numbers
function max(uint256 _a, uint256 _b) internal pure returns (uint256)
```

#### bytes32ToString

Converts a bytes32 value to a string

```solidity:no-line-numbers
function bytes32ToString(bytes32 _bytes32) internal pure returns (string)
```

##### Arguments

| Name | Type | Description |
| ---- | ---- | ----------- |
| _bytes32 | bytes32 | bytes32 data to be converted to string |

##### Return values

| Name | Type | Description |
| ---- | ---- | ----------- |
| [0] | string | string  converted string representation |

#### stringToBytes32

Converts a string to a bytes32 value

```solidity:no-line-numbers
function stringToBytes32(string _string) internal pure returns (bytes32 result)
```

##### Arguments

| Name | Type | Description |
| ---- | ---- | ----------- |
| _string | string | a sting to be converted to bytes32 |

##### Return values

| Name | Type | Description |
| ---- | ---- | ----------- |
| result | bytes32 | converted bytes32 representation |

#### addressToBytes32

```solidity:no-line-numbers
function addressToBytes32(address _addr) internal pure returns (bytes32 result)
```

#### bytes32ToAddress

```solidity:no-line-numbers
function bytes32ToAddress(bytes32 _bytes32) internal pure returns (address addr)
```

#### isOptionSet

```solidity:no-line-numbers
function isOptionSet(bytes1 _options, uint8 _bit) internal pure returns (bool isSet)
```

#### truncateQuantity

```solidity:no-line-numbers
function truncateQuantity(uint256 _quantity, uint8 _fromDecimals, uint8 _toDecimals) internal pure returns (uint256)
```

#### scaleQuantity

Scales a token quantity between `_fromDecimals` and `_toDecimals`

```solidity:no-line-numbers
function scaleQuantity(uint256 _quantity, uint8 _fromDecimals, uint8 _toDecimals) internal pure returns (uint256)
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
| [0] | uint256 | uint256 Scaled token quantity |

#### checkNonZero

Reverts with `DexalotErrors.ZeroAddress()` if `_addr` is `address(0)`

```solidity:no-line-numbers
function checkNonZero(address _addr) internal pure
```

##### Arguments

| Name | Type | Description |
| ---- | ---- | ----------- |
| _addr | address | Address to validate |

#### checkNonZeroAmount

Reverts with `DexalotErrors.ZeroAmount()` if `_amount` is `0`

```solidity:no-line-numbers
function checkNonZeroAmount(uint256 _amount) internal pure
```

##### Arguments

| Name | Type | Description |
| ---- | ---- | ----------- |
| _amount | uint256 | Amount to validate |

#### removeFromAddressArray

Swap-and-pop helper removing the first occurrence of `_item` from `_arr`

```solidity:no-line-numbers
function removeFromAddressArray(address[] _arr, address _item) internal
```

##### Arguments

| Name | Type | Description |
| ---- | ---- | ----------- |
| _arr | address[] | Storage array of addresses |
| _item | address | Address element to remove |

#### bubbleRevert

Re-throws raw revert returndata `_reason` from a failed external `try/catch`

```solidity:no-line-numbers
function bubbleRevert(bytes _reason) internal pure
```

##### Arguments

| Name | Type | Description |
| ---- | ---- | ----------- |
| _reason | bytes | Raw ABI-encoded revert payload |

#### getIdForToken

Returns the symbolId that consists of symbol+chainid

```solidity:no-line-numbers
function getIdForToken(bytes32 _symbol, uint32 _srcChainId) internal pure returns (bytes32 id)
```

##### Arguments

| Name | Type | Description |
| ---- | ---- | ----------- |
| _symbol | bytes32 | token symbol of an asset |
| _srcChainId | uint32 | chain id where the asset exists |

##### Return values

| Name | Type | Description |
| ---- | ---- | ----------- |
| id | bytes32 | the resulting symbolId |

#### maxRoundingDust

Returns the maximum tolerated lending-protocol rounding dust for a token's decimals

**Dev notes:** \
18-dec: 1e11 wei | 8-dec: 2 satoshis | 6-dec: 10 raw units

```solidity:no-line-numbers
function maxRoundingDust(uint8 _decimals) internal pure returns (uint256)
```

#### getBalance

```solidity:no-line-numbers
function getBalance(address _token, address _account) internal view returns (uint256)
```

#### sendNative

```solidity:no-line-numbers
function sendNative(address _to, uint256 _amount) internal
```

#### sendNative

```solidity:no-line-numbers
function sendNative(address _to, uint256 _amount, enum UtilsLibrary.NativeTransferError _errorType) internal
```

#### getQuoteAmount

Returns the quote amount for a given price and quantity

```solidity:no-line-numbers
function getQuoteAmount(uint8 _baseDecimals, uint256 _price, uint256 _quantity) internal pure returns (uint256 quoteAmount)
```

##### Arguments

| Name | Type | Description |
| ---- | ---- | ----------- |
| _baseDecimals | uint8 | base Token decimals of the trading pair |
| _price | uint256 | price |
| _quantity | uint256 | quantity |

##### Return values

| Name | Type | Description |
| ---- | ---- | ----------- |
| quoteAmount | uint256 | quote amount |

#### slice

Copied from Layer0 Libs

```solidity:no-line-numbers
function slice(bytes _bytes, uint256 _start, uint256 _length) internal pure returns (bytes)
```

##### Arguments

| Name | Type | Description |
| ---- | ---- | ----------- |
| _bytes | bytes | Bytes to slice |
| _start | uint256 | Start |
| _length | uint256 | Length |

##### Return values

| Name | Type | Description |
| ---- | ---- | ----------- |
| [0] | bytes | bytes   Bytes returned |

