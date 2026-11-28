export const prisma = new Proxy({} as any, {
  get() {
    return new Proxy(() => Promise.reject(new Error("Read-only host: DB disabled")), {
      get() {
        return () => Promise.reject(new Error("Read-only host: DB disabled"));
      },
    });
  },
});
