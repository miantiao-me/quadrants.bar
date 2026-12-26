// The subset of the Metrix.Bar Worker API used by this dashboard.
export interface Environment {
  readonly phase?: "preflight" | "live";
  inputs?: Record<string, unknown>;
  openMode?: "flyout" | "dialog" | "window" | "fullscreen";
  viewport?: { width: number; height: number; titleBar?: { height: number } };
}

interface PanelState {
  open: boolean;
  fullScreen: boolean;
}

declare global {
  const matchMedia: (query: string) => {
    matches: boolean;
    addEventListener(type: "change", callback: () => void): void;
    removeEventListener(type: "change", callback: () => void): void;
  };

  const $metrix: {
    caniuse(feature: string): Promise<boolean>;
    invalidate(): void;
    system(command: "app.locale"): Promise<unknown>;
    registerShortcut(accelerator: string): Promise<void>;
    unregisterShortcut(accelerator: string): Promise<void>;
    settings: { open(): Promise<void> };
    panel: {
      state(): Promise<PanelState>;
      open(): Promise<PanelState>;
      close(): Promise<PanelState>;
      setFullScreen(full: boolean): Promise<PanelState>;
      isFullScreen(): Promise<boolean>;
    };
  };
}
