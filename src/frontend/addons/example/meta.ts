/** The example add-on's identity and data version, shared by its module and slots. */
export const meta = {
  id: "example",
  version: 2,
  // Version 1 stored a bare number of taps.
  migrate: (data: unknown, from: number) =>
    from < 2 && typeof data === "number" ? { taps: data } : data,
};
