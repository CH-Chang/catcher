export interface SessionSeal {
  close(state: string, context: string): Promise<string>;
  open(sealed: string, context: string): Promise<string>;
}

export const noSeal: SessionSeal = {
  close: async (state) => state,
  open: async (sealed) => sealed,
};
