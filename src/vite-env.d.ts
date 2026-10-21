/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_TOMTOM_API_KEY: string;
  readonly VITE_MAPBOX_API_KEY: string;
  readonly VITE_MAPPLS_API_KEY: string;
  readonly VITE_MAPPLS_CLIENT_ID: string;
  readonly VITE_MAPPLS_CLIENT_SECRET: string;
  readonly VITE_TRAFFIXAI_API: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
