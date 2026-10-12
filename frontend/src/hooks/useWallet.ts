"use client";

import { BrowserProvider, JsonRpcSigner } from "ethers";
import { useCallback, useEffect, useState } from "react";

type WalletState = {
  account: string;
  chainId: number | null;
  provider: BrowserProvider | null;
  signer: JsonRpcSigner | null;
  isMetaMaskInstalled: boolean;
  isConnecting: boolean;
  error: string;
};

const initialState: WalletState = {
  account: "",
  chainId: null,
  provider: null,
  signer: null,
  isMetaMaskInstalled: false,
  isConnecting: false,
  error: "",
};

export function useWallet() {
  const [state, setState] = useState<WalletState>(initialState);

  const syncWallet = useCallback(async () => {
    if (!window.ethereum) {
      setState((prev) => ({
        ...prev,
        isMetaMaskInstalled: false,
        provider: null,
        signer: null,
        account: "",
        chainId: null,
      }));
      return;
    }

    try {
      const provider = new BrowserProvider(window.ethereum);
      const accounts = (await window.ethereum.request({
        method: "eth_accounts",
      })) as string[];
      const chainHex = (await window.ethereum.request({
        method: "eth_chainId",
      })) as string;

      const account = accounts[0] ?? "";
      const signer = account ? await provider.getSigner(account) : null;

      setState((prev) => ({
        ...prev,
        provider,
        signer,
        account,
        chainId: Number(chainHex),
        isMetaMaskInstalled: true,
        error: "",
      }));
    } catch (error) {
      const message =
        error instanceof Error ? error.message : "Failed to sync wallet";
      setState((prev) => ({ ...prev, error: message }));
    }
  }, []);

  const connectWallet = useCallback(async () => {
    if (!window.ethereum) {
      setState((prev) => ({
        ...prev,
        error: "MetaMask is not installed in this browser.",
        isMetaMaskInstalled: false,
      }));
      return;
    }

    try {
      setState((prev) => ({ ...prev, isConnecting: true, error: "" }));
      const provider = new BrowserProvider(window.ethereum);
      const accounts = (await window.ethereum.request({
        method: "eth_requestAccounts",
      })) as string[];
      const chainHex = (await window.ethereum.request({
        method: "eth_chainId",
      })) as string;

      const account = accounts[0] ?? "";
      const signer = account ? await provider.getSigner(account) : null;

      setState((prev) => ({
        ...prev,
        provider,
        signer,
        account,
        chainId: Number(chainHex),
        isMetaMaskInstalled: true,
        isConnecting: false,
        error: "",
      }));
    } catch (error) {
      const message =
        error instanceof Error ? error.message : "Failed to connect wallet";
      setState((prev) => ({
        ...prev,
        isConnecting: false,
        error: message,
      }));
    }
  }, []);

  const disconnectWallet = useCallback(() => {
    setState((prev) => ({
      ...prev,
      account: "",
      signer: null,
      error: "",
    }));
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => {
      void syncWallet();
    }, 0);

    if (!window.ethereum) return;

    const onAccountsChanged = () => {
      void syncWallet();
    };

    const onChainChanged = () => {
      void syncWallet();
    };

    window.ethereum.on?.("accountsChanged", onAccountsChanged);
    window.ethereum.on?.("chainChanged", onChainChanged);

    return () => {
      clearTimeout(timer);
      window.ethereum?.removeListener?.("accountsChanged", onAccountsChanged);
      window.ethereum?.removeListener?.("chainChanged", onChainChanged);
    };
  }, [syncWallet]);

  return {
    ...state,
    connectWallet,
    disconnectWallet,
    refreshWallet: syncWallet,
  };
}
