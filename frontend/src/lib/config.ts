const fallback = "0x0000000000000000000000000000000000000000";

export const DAO_CONTRACT_ADDRESS =
  process.env.NEXT_PUBLIC_DAO_ADDRESS ?? fallback;
export const TOKEN_CONTRACT_ADDRESS =
  process.env.NEXT_PUBLIC_TOKEN_ADDRESS ?? fallback;
