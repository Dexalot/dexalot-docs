---
headerDepth: 4
---

# IOmniVaultManager

## Struct Types

### VaultDetails

```solidity
struct VaultDetails {
  string name;
  address proposer;
  address omniTrader;
  enum IOmniVaultManager.VaultStatus status;
  address executor;
  address shareToken;
  address dexalotRFQ;
  uint32[] chainIds;
  uint16[] tokens;
}
```
### BatchState

```solidity
struct BatchState {
  uint32 finalizedAt;
  enum IOmniVaultManager.BatchStatus status;
  bytes32 depositHash;
  bytes32 withdrawalHash;
  bytes32 stateHash;
}
```
### VaultState

```solidity
struct VaultState {
  uint256 vaultId;
  uint16[] tokenIds;
  uint256[] balances;
}
```
### DepositFufillment

```solidity
struct DepositFufillment {
  bytes32 depositRequestId;
  bool process;
  uint16[] tokenIds;
  uint256[] amounts;
}
```
### WithdrawalFufillment

```solidity
struct WithdrawalFufillment {
  bytes32 withdrawalRequestId;
  bool process;
}
```
### AssetInfo

```solidity
struct AssetInfo {
  bytes32 symbol;
  enum IOmniVaultManager.AssetType tokenType;
  uint8 precision;
  uint32 minPerDeposit;
  uint32 maxPerDeposit;
}
```
### TransferRequest

```solidity
struct TransferRequest {
  enum IOmniVaultManager.RequestStatus status;
  uint32 timestamp;
  uint208 shares;
}
```
### SkewFeeConfig

```solidity
struct SkewFeeConfig {
  uint16 baseTokenId;
  uint16 quoteTokenId;
  uint16 feeBps;
  uint16 minBaseBps;
  uint16 maxBaseBps;
}
```
### RequestLimit

```solidity
struct RequestLimit {
  uint248 lastBatchId;
  uint8 pendingCount;
}
```

## Enum Types

### VaultStatus

```solidity
enum VaultStatus {
  NONE,
  ACTIVE,
  PAUSED,
  DEPRECATED
}
```
### BatchStatus

```solidity
enum BatchStatus {
  NONE,
  FINALIZED,
  SETTLED,
  UNWOUND
}
```
### RequestStatus

```solidity
enum RequestStatus {
  DEPOSIT_REQUESTED,
  WITHDRAWAL_REQUESTED,
  DEPOSIT_SUCCESS,
  WITHDRAWAL_SUCCESS,
  DEPOSIT_FAILED,
  WITHDRAWAL_FAILED
}
```
### AssetType

```solidity
enum AssetType {
  BASE,
  QUOTE,
  REWARD,
  OTHER
}
```

## Events

### TransferRequestUpdate

```solidity:no-line-numbers
event TransferRequestUpdate(bytes32 requestId, uint256 batchId, address user, enum IOmniVaultManager.RequestStatus status, uint16[] tokenIds, uint256[] amounts)
```

### BatchUpdate

```solidity:no-line-numbers
event BatchUpdate(uint256 batchId, enum IOmniVaultManager.BatchStatus status)
```

### DepositFee

```solidity:no-line-numbers
event DepositFee(bytes32 requestId, uint16 tokenId, uint256 feeUsd)
```

## Errors

### OmniVaultError

## Methods

### External

#### bulkSettleState

```solidity:no-line-numbers
function bulkSettleState(uint256[] _prices, struct IOmniVaultManager.VaultState[] _vaults, struct IOmniVaultManager.DepositFufillment[] _deposits, struct IOmniVaultManager.WithdrawalFufillment[] _withdrawals) external
```

#### requestWithdrawal

```solidity:no-line-numbers
function requestWithdrawal(uint256 _vaultId, uint208 _shares) external returns (bytes32 requestId)
```

#### requestDeposit

```solidity:no-line-numbers
function requestDeposit(uint256 _vaultId, uint16[] _tokens, uint256[] _amounts) external returns (bytes32 requestId)
```

#### vaultDetails

```solidity:no-line-numbers
function vaultDetails(uint256 _vaultId) external view returns (string name, address proposer, address omniTrader, enum IOmniVaultManager.VaultStatus status, address executor, address shareToken, address dexalotRFQ)
```

