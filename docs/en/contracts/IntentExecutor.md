---
headerDepth: 4
---

# IntentExecutor

**IntentExecutor**

Fills intent orders from OmniVault DexalotRFQ inventory. Supports UniswapX: the filler bot calls
        fillUniswapX, the reactor sends the swapper&#x27;s input here and calls back reactorCallback, which swaps the
        input on a vault&#x27;s DexalotRFQ via DexalotRouter (which enforces the allowed RFQ list) using a quote signed
        by that vault&#x27;s swap signer for this contract, then pays the output for the reactor to send to the swapper.
        Pays the RFQ all of the input and takes only what each order owes, at the quoted price or better for the
        vault, so it holds no balance between transactions; anything left here can be swept by the admin.

## Variables

### Public

| Name | Type |
| --- | --- |
| FILLER_ROLE | bytes32 |
| VERSION | bytes32 |
| reactor | contract IUniswapXReactor |
| router | address |

### Private

| Name | Type |
| --- | --- |
| __gap | uint256[50] |

## Methods

### Public

#### constructor

```solidity:no-line-numbers
constructor() public
```

#### initialize

Sets the reactor and router, and grants the admin and filler roles

```solidity:no-line-numbers
function initialize(address _admin, address _filler, address _reactor, address _router) public
```

##### Arguments

| Name | Type | Description |
| ---- | ---- | ----------- |
| _admin | address | The address to be granted the admin role |
| _filler | address | The filler bot's address, granted the filler role |
| _reactor | address | The UniswapX reactor |
| _router | address | The DexalotRouter |

### External

#### receive

Allows the contract to receive native output from DexalotRFQ and refunds from the reactor

```solidity:no-line-numbers
receive() external payable
```

#### setApprovals

Approves the router (input) and reactor (output) once per token instead of on every fill

**Dev notes:** \
Called by the filler bot the first time it trades a token. Both spenders are fixed and only pull from
     msg.sender, so they can only use these allowances during a call made by this contract. Always the
     max allowance, only the admin can revoke.

```solidity:no-line-numbers
function setApprovals(address[] _tokens) external
```

##### Arguments

| Name | Type | Description |
| ---- | ---- | ----------- |
| _tokens | address[] | Tokens to approve |

#### revokeApprovals

Revokes the router and reactor allowances, e.g. if either is compromised

```solidity:no-line-numbers
function revokeApprovals(address[] _tokens) external
```

##### Arguments

| Name | Type | Description |
| ---- | ---- | ----------- |
| _tokens | address[] | Tokens to revoke |

#### fillUniswapX

Fills a single UniswapX order using a vault DexalotRFQ quote

```solidity:no-line-numbers
function fillUniswapX(struct SignedOrder _order, struct IDexalotRFQ.Order _rfqOrder, bytes _rfqSignature) external
```

##### Arguments

| Name | Type | Description |
| ---- | ---- | ----------- |
| _order | struct SignedOrder | Signed UniswapX order from the UniswapX orders API |
| _rfqOrder | struct IDexalotRFQ.Order | DexalotRFQ order with maker set to the vault's DexalotRFQ, taker and destTrader set to this contract |
| _rfqSignature | bytes | Signature of the DexalotRFQ order by the vault's swap signer |

#### reactorCallback

Called by the reactor after the swapper's input has been sent here

```solidity:no-line-numbers
function reactorCallback(struct ResolvedOrder[] _resolvedOrders, bytes _callbackData) external
```

##### Arguments

| Name | Type | Description |
| ---- | ---- | ----------- |
| _resolvedOrders | struct ResolvedOrder[] | Resolved orders, only single order fills are supported |
| _callbackData | bytes | Encoded DexalotRFQ order and signature |

#### sweep

Withdraws anything left in this contract, i.e. tokens sent to it by mistake

```solidity:no-line-numbers
function sweep(address _token, address payable _to, uint256 _amount) external
```

##### Arguments

| Name | Type | Description |
| ---- | ---- | ----------- |
| _token | address | Token to withdraw, address(0) for native |
| _to | address payable | Recipient |
| _amount | uint256 | Amount to withdraw |

### Internal

#### _authorizeUpgrade

Only the admin can upgrade the contract

```solidity:no-line-numbers
function _authorizeUpgrade(address newImplementation) internal
```

##### Arguments

| Name | Type | Description |
| ---- | ---- | ----------- |
| newImplementation | address | The address of the new implementation |

### Private

#### _balanceOf

```solidity:no-line-numbers
function _balanceOf(address _token) private view returns (uint256)
```

