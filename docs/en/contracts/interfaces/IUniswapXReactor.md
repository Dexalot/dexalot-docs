---
headerDepth: 4
---

### OrderInfo

Mirrors UniswapX src/base/ReactorStructs.sol, IReactor and IReactorCallback. Field order must match for ABI
        encoding of signed orders and decoding of reactor callbacks.

```solidity
struct OrderInfo {
  address reactor;
  address swapper;
  uint256 nonce;
  uint256 deadline;
  address additionalValidationContract;
  bytes additionalValidationData;
}
```
### InputToken

```solidity
struct InputToken {
  address token;
  uint256 amount;
  uint256 maxAmount;
}
```
### OutputToken

```solidity
struct OutputToken {
  address token;
  uint256 amount;
  address recipient;
}
```
### ResolvedOrder

```solidity
struct ResolvedOrder {
  struct OrderInfo info;
  struct InputToken input;
  struct OutputToken[] outputs;
  bytes sig;
  bytes32 hash;
}
```
### SignedOrder

```solidity
struct SignedOrder {
  bytes order;
  bytes sig;
}
```
# IUniswapXReactor

## Methods

### External

#### executeWithCallback

```solidity:no-line-numbers
function executeWithCallback(struct SignedOrder order, bytes callbackData) external payable
```

# IUniswapXReactorCallback

## Methods

### External

#### reactorCallback

```solidity:no-line-numbers
function reactorCallback(struct ResolvedOrder[] resolvedOrders, bytes callbackData) external
```

