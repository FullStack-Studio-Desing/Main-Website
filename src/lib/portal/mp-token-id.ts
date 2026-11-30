/**
 * MP.js (Mexico account) wants an ID to mint a card token. Clients often have no
 * RFC/CURP, so we send the generic public RFC and never ask the payer for one.
 */
export const TOKEN_PLACEHOLDER_ID = {
  identificationType: "RFC" as const,
  identificationNumber: "XAXX010101000",
};

/** The client's own tax ID when the studio has it on file, else the placeholder. */
export function tokenIdentification(
  type: "RFC" | "CURP" | null | undefined,
  number: string | null | undefined,
) {
  const value = number?.trim().toUpperCase();
  return value
    ? { identificationType: type ?? "RFC", identificationNumber: value }
    : TOKEN_PLACEHOLDER_ID;
}
