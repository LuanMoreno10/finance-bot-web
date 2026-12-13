import type { CapacitorConfig } from "@capacitor/cli";

const config: CapacitorConfig = {
  // Identificador único da app nas lojas. Muda-o antes da primeira publicação se tiveres
  // um domínio próprio (ex.: com.teudominio.pocket); depois de publicado não pode mudar.
  appId: "pt.pocket.app",
  appName: "Pocket",
  webDir: "dist",
  plugins: {
    SplashScreen: {
      launchShowDuration: 600,
      backgroundColor: "#4f46e5",
      showSpinner: false,
    },
  },
};

export default config;
