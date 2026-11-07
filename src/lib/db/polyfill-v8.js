// Polyfill Bun v8 isBuildingSnapshot issue for BSON/Mongoose compatibility
if (
  typeof process !== "undefined" &&
  typeof process.getBuiltinModule === "function"
) {
  const origGetBuiltinModule = process.getBuiltinModule;
  process.getBuiltinModule = function (name) {
    if (name === "v8") {
      const mod = origGetBuiltinModule.call(process, name);
      return {
        ...mod,
        startupSnapshot: {
          isBuildingSnapshot: () => false,
        },
      };
    }
    return origGetBuiltinModule.call(process, name);
  };
}

// Ensure Windows DNS SRV record resolution works with public fallback
if (typeof process !== "undefined" && typeof require !== "undefined") {
  try {
    const dns = require("dns");
    if (dns && typeof dns.setServers === "function") {
      dns.setServers(["8.8.8.8", "8.8.4.4", "1.1.1.1"]);
    }
  } catch {
    // Ignore in non-Node or browser environments
  }
}
