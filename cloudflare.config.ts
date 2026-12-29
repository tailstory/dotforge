import { bindings, defineConfig } from "cf/config";

export default defineConfig({
  worker: {
    name: "dotforge",
    compatibilityDate: "2026-12-15",
    entrypoint: "@astrojs/cloudflare/entrypoints/server",
    workersDev: false,
    previewUrls: true,
    placement: {
      mode: "smart",
    },
    observability: {
      logs: {
        enabled: true,
        invocationLogs: true,
      },
      traces: {
        enabled: true,
      },
    },
    domains: ["dotforge.tailstory.dev"],
    env: {
      CF_VERSION_METADATA: bindings.versionMetadata(),
      ASSETS: bindings.assets(),
    },
  },
});
