export interface BlockstreamAddressResponse {
  chain_stats?: {
    funded_txo_sum?: number;
    spent_txo_sum?: number;
  };
}

export interface BlockstreamTxResponse {
  vin?: Array<{ prevout?: { scriptpubkey_address?: string } }>;
  vout?: Array<{ value?: number; scriptpubkey_address?: string }>;
  status?: { block_height?: number; block_time?: number };
}

export interface EthJsonRpcResponse {
  jsonrpc: string;
  id: number;
  result?: unknown;
  error?: { code: number; message: string };
}

export interface EthTxResponse {
  from?: string;
  to?: string;
  value?: string;
  blockNumber?: string;
}

export interface EthLogEntry {
  address?: string;
  topics?: string[];
  data?: string;
}

export interface EthReceiptResponse {
  status?: string;
  logs?: EthLogEntry[];
}

export interface SolBalanceResult {
  value?: number;
}

export interface SolTxResult {
  slot?: number;
  blockTime?: number;
  meta?: {
    preBalances?: number[];
    postBalances?: number[];
  };
  transaction?: {
    message?: {
      accountKeys?: string[];
    };
  };
}

export interface SolPriorityFee {
  prioritizationFee?: number;
}

export interface XmrGetInfoResult {
  height?: number;
}

export interface XmrGetTransactionsResponse {
  txs?: Array<{
    block_height?: number;
    block_timestamp?: number;
  }>;
}

export interface XmrBroadcastResponse {
  status?: string;
  reason?: string;
  tx_hash?: string;
}

export interface XmrFeeEstimateResult {
  fee?: number;
}

export interface LtcAddressResponse {
  chain_stats?: {
    funded_txo_sum?: number;
    spent_txo_sum?: number;
  };
}

export interface LtcTxResponse {
  vin?: Array<{ prevout?: { scriptpubkey_address?: string } }>;
  vout?: Array<{ value?: number; scriptpubkey_address?: string }>;
  status?: { block_height?: number; block_time?: number };
}

export interface LtcFeeResponse {
  fastestFee?: number;
  halfHourFee?: number;
  economyFee?: number;
}
