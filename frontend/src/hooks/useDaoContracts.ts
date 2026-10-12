"use client";

import { BrowserProvider, Contract, isAddress, JsonRpcSigner } from "ethers";
import { useMemo } from "react";
import { DAO_ABI, ERC20_ABI } from "@/lib/abi";

const ZERO_ADDRESS = "0x0000000000000000000000000000000000000000";

function isConfiguredAddress(address: string): boolean {
  return isAddress(address) && address.toLowerCase() !== ZERO_ADDRESS;
}

type UseDaoContractsArgs = {
  provider: BrowserProvider | null;
  signer: JsonRpcSigner | null;
  daoAddress: string;
  tokenAddress: string;
};

export function useDaoContracts({
  provider,
  signer,
  daoAddress,
  tokenAddress,
}: UseDaoContractsArgs) {
  const isReady = useMemo(
    () =>
      Boolean(
        provider &&
          isConfiguredAddress(daoAddress) &&
          isConfiguredAddress(tokenAddress)
      ),
    [provider, daoAddress, tokenAddress]
  );

  const daoRead = useMemo(() => {
    if (!provider || !isConfiguredAddress(daoAddress)) return null;
    return new Contract(daoAddress, DAO_ABI, provider);
  }, [provider, daoAddress]);

  const daoWrite = useMemo(() => {
    if (!signer || !isConfiguredAddress(daoAddress)) return null;
    return new Contract(daoAddress, DAO_ABI, signer);
  }, [signer, daoAddress]);

  const tokenRead = useMemo(() => {
    if (!provider || !isConfiguredAddress(tokenAddress)) return null;
    return new Contract(tokenAddress, ERC20_ABI, provider);
  }, [provider, tokenAddress]);

  const tokenWrite = useMemo(() => {
    if (!signer || !isConfiguredAddress(tokenAddress)) return null;
    return new Contract(tokenAddress, ERC20_ABI, signer);
  }, [signer, tokenAddress]);

  return {
    isReady,
    daoRead,
    daoWrite,
    tokenRead,
    tokenWrite,
  };
}
