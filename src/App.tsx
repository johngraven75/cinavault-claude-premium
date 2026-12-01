// Build 140 Futuristic Application Shell compatibility retained by Build 170.
import "./styles/poster-card-standard.css";
import "./styles/media-row-poster-final-fix.css";
import "./styles/media-card-hard-fix.css";
import "./styles/media-card-final-standard.css";
import { useCallback, useEffect, useMemo, useRef, lazy, Suspense } from "react";
import type { FC, JSX, LazyExoticComponent, WheelEvent } from "react";
import { invoke } from "@tauri-apps/api/core";
import { getCurrentWindow } from "@tauri-apps/api/window";
import { AnimatePresence, MotionConfig, motion } from "framer-motion";
import { BrainCircuit, Layers3, RadioTower, Sparkles } from "lucide-react";
import { useAppStore, type TabId } from "./store/appStore";
import { applyTheme } from "./themes";
import "./data/pluginAdapterInitialize";
import Sidebar from "./components/Sidebar";
import Header from "./components/Header";
import ExperienceBackdrop from "./components/experience/ExperienceBackdrop";
import HomeTab from "./components/tabs/HomeTab";
// Every other tab is code-split: the startup bundle used to include all
// fifteen tabs (plus their heavy imports) before first paint, even though
// the user only ever sees Home first. These load on demand when the tab
// opens; Home stays eager so first paint is unchanged.
const MediaSourcesTab = lazy(() => import("./components/tabs/MediaSourcesTab"));
const DownloadsTab = lazy(() => import("./components/tabs/DownloadsTab"));
const LiveTVTab = lazy(() => import("./components/tabs/LiveTVTab"));
const CastingTab = lazy(() => import("./components/tabs/CastingTab"));
const ServerTab = lazy(() => import("./components/tabs/ServerTab"));
const SecurityTab = lazy(() => import("./components/tabs/SecurityTab"));
const RemoteAccessTab = lazy(() => import("./components/tabs/RemoteAccessTab"));
const AdvancedTab = lazy(() => import("./components/tabs/AdvancedTab"));
const CloudNASTab = lazy(() => import("./components/tabs/CloudNASTab"));
const PluginsTab = lazy(() => import("./components/tabs/PluginsTab"));
const AIDiagnosticsTab = lazy(() => import("./components/tabs/AIDiagnosticsTab"));
const HFModelsTab = lazy(() => import("./components/tabs/HFModelsTab"));
const SettingsTab = lazy(() => import("./components/tabs/SettingsTab"));
const AccountTab = lazy(() => import("./components/tabs/AccountTab"));
import FirstRunSetup from "./components/setup/FirstRunSetup";
import PaywallHost from "./components/paywall/PaywallHost";
import { HoloSkeletonCard, StatusBeacon } from "./components/holo/CinematicLoaders";
import { pluginEngine } from "./data/pluginAdapter";
import {
  getWheelDeltaPixels,
  getWheelScrolledTop,
} from "./utils/pageWheelScroll";
import { AI_MEDIA_AGENT_ENABLED } from "./services/aiMediaAgent";
import { startAiMediaAutopilot } from "./services/aiMediaAutopilot";
import { startPosterAutopilot } from "./services/aiPosterAutopilot";
import { getPreferredMediaServer } from "./services/serverProvider";
import { getEnabledCinaVaultFeatures } from "./features/cinavaultFeatureSuite";
import {
  ensurePermanentMediaPluginsAtStartup,
  initializePermanentMediaPluginsAtStartup,
} from "./services/startupMediaPluginService";

type TabComponent = FC | LazyExoticComponent<FC>;

const TAB_COMPONENTS: Record<TabId, TabComponent> = {
  home: HomeTab,
  sources: MediaSourcesTab,
  downloads: DownloadsTab,
  livetv: LiveTVTab,
  casting: CastingTab,
  server: ServerTab,
  security: SecurityTab,
  remote: RemoteAccessTab,
  advanced: AdvancedTab,
  cloud: CloudNASTab,
  plugins: PluginsTab,
  ai: AIDiagnosticsTab,
  "hf-models": HFModelsTab,
  settings: SettingsTab,
  account: AccountTab,
};

const TAB_TITLES: Record<
  TabId,
  { eyebrow: string; title: string; subtitle: string; mode: string }
> = {
  home: {
    eyebrow: "Cinematic Library",
    title: "The Vault",
    subtitle:
      "An AI-organized media universe with compact visual shelves, instant playback, living artwork, and automatic repair.",
    mode: "Experience",
  },
  sources: {
    eyebrow: "Autonomous Ingestion",
    title: "Source Constellation",
    subtitle:
      "Connect local folders, drives, cloud storage, and network libraries. New sources scan and enrich automatically.",
    mode: "Ingest",
  },
  downloads: {
    eyebrow: "Acquisition Stream",
    title: "Incoming Media",
    subtitle:
      "Observe downloads, imports, and automated handoff into the managed library pipeline.",
    mode: "Queue",
  },
  livetv: {
    eyebrow: "Broadcast Fabric",
    title: "Live Signal",
    subtitle:
      "Navigate channels, guide intelligence, and live streams through a unified cinematic interface.",
    mode: "Broadcast",
  },
  casting: {
    eyebrow: "Connected Experience",
    title: "Casting Center",
    subtitle:
      "Discover Chromecast, AirPlay, Smart View, and DLNA receivers on the network, connect, and beam what's playing.",
    mode: "Beam",
  },
  server: {
    eyebrow: "Embedded Media Core",
    title: "Server Nexus",
    subtitle:
      "Control the zero-setup media server, runtime services, streaming health, and connected clients.",
    mode: "Core",
  },
  security: {
    eyebrow: "Trusted Compute",
    title: "Security Matrix",
    subtitle:
      "Manage identity, encryption, VPN protection, threat scanning, and privacy boundaries.",
    mode: "Guard",
  },
  remote: {
    eyebrow: "Anywhere Access",
    title: "Remote Orbit",
    subtitle:
      "Automatic NAT traversal, encrypted cloud relay, account sessions, and remote client reachability.",
    mode: "Relay",
  },
  advanced: {
    eyebrow: "Expert Systems",
    title: "Control Lab",
    subtitle:
      "Deep diagnostics, repair controls, platform tuning, and advanced operational tooling.",
    mode: "Tune",
  },
  cloud: {
    eyebrow: "Storage Fabric",
    title: "Cloud Mesh",
    subtitle:
      "Unify NAS devices, cloud providers, sync paths, and distributed media storage.",
    mode: "Mesh",
  },
  plugins: {
    eyebrow: "Capability Layer",
    title: "Extension Forge",
    subtitle:
      "Manage metadata engines, compatibility bridges, playback tools, and permanent media extensions.",
    mode: "Extend",
  },
  ai: {
    eyebrow: "Autonomous Media Intelligence",
    title: "AI Autopilot",
    subtitle:
      "Observe and guide automated scanning, identification, artwork retrieval, repair, and library optimization.",
    mode: "Neural",
  },
  "hf-models": {
    eyebrow: "Public Model Intelligence",
    title: "Hugging Face Models",
    subtitle: "Search and select free, public, ungated reasoning models for CinaVault AI.",
    mode: "Models",
  },
  settings: {
    eyebrow: "Experience Design",
    title: "Personalize CinaVault",
    subtitle:
      "Shape appearance, behavior, automation policy, and persistent application preferences.",
    mode: "Config",
  },
  account: {
    eyebrow: "Account & Plan",
    title: "Your CinaVault",
    subtitle:
      "Plan status, CinaVault Plus license activation, and server administration.",
    mode: "Account",
  },
};

// Tab transitions animate only transform and opacity so they stay on the
// compositor; animating filter: blur() repainted the whole workspace each frame.
const TAB_MOTION = {
  initial: {
    opacity: 0,
    y: 28,
    scale: 0.975,
    rotateX: 2.2,
  },
  animate: {
    opacity: 1,
    y: 0,
    scale: 1,
    rotateX: 0,
  },
  exit: {
    opacity: 0,
    y: -16,
    scale: 0.988,
    rotateX: -1.5,
  },
};

function findScrollableAncestor(
  target: Element,
  root: HTMLElement,
): HTMLElement {
  let node: HTMLElement | null =
    target instanceof HTMLElement ? target : target.parentElement;

  while (node && node !== root) {
    const style = window.getComputedStyle(node);
    if (
      /(auto|scroll)/.test(style.overflowY) &&
      node.scrollHeight > node.clientHeight
    ) {
      return node;
    }
    node = node.parentElement;
  }

  return root;
}

function canScrollInDirection(
  element: HTMLElement,
  deltaPixels: number,
): boolean {
  if (deltaPixels > 0) {
    return element.scrollTop + element.clientHeight < element.scrollHeight - 1;
  }
  if (deltaPixels < 0) {
    return element.scrollTop > 0;
  }
  return false;
}

function readLocalPersistedState(): Record<string, string> {
  try {
    const raw = localStorage.getItem("cinavault_state");
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === "object" && !Array.isArray(parsed)
      ? parsed
      : {};
  } catch {
    return {};
  }
}

async function saveAllSettingsToBackend(
  state: Record<string, string>,
): Promise<void> {
  try {
    localStorage.setItem("cinavault_state", JSON.stringify(state));
  } catch (error) {
    console.warn("Local settings backup failed:", error);
  }
  // Was: one `await invoke("set_setting")` per key, in series — ~40 IPC
  // round trips on every debounced save, each holding the backend settings
  // lock in turn. The keys are independent, so issue them concurrently and
  // surface a failure if any of them is rejected (previously the first
  // rejection aborted the save and the caller reported it).
  const results = await Promise.allSettled(
    Object.entries(state).map(([key, value]) =>
      invoke("set_setting", { key, value }),
    ),
  );
  const failed = results.filter(
    (result): result is PromiseRejectedResult => result.status === "rejected",
  );
  if (failed.length > 0) {
    throw new Error(
      `Failed to save ${failed.length} setting(s): ${String(failed[0].reason)}`,
    );
  }
}

export default function App(): JSX.Element {
  const {
    activeTab,
    currentTheme,
    sidebarCollapsed,
    settings,
    featureSettings,
    metadataProviders,
    scheduledTasks,
    cloudServices,
    libraryView,
    mediaItems,
    setMediaItems,
    addStatusMessage,
    getPersistedState,
    restorePersistedState,
  } = useAppStore();

  const isSaving = useRef(false);
  const hasRestoredSettings = useRef(false);
  const mainScrollRef = useRef<HTMLDivElement | null>(null);
  const activeTitle = TAB_TITLES[activeTab];
  const featureCount = useMemo(() => getEnabledCinaVaultFeatures().length, []);
  const serverName = useMemo(() => getPreferredMediaServer().primary, []);
  // initializePermanentMediaPluginsAtStartup() re-derives its result from a
  // static plugin bundle check (not reactive state), so it belongs behind
  // useMemo like the two calls above it — calling it bare in the render body
  // re-ran it on every activeTab/theme/etc. change instead of once.
  const startupPluginsReady = useMemo(
    () => initializePermanentMediaPluginsAtStartup().ready,
    [],
  );
  const aiAutopilotEnabled = settings.ai_media_autopilot_enabled !== "false";

  const saveState = useCallback(async () => {
    if (isSaving.current || !hasRestoredSettings.current) return;
    isSaving.current = true;
    try {
      await saveAllSettingsToBackend(getPersistedState());
    } catch (error) {
      console.error("Save state error:", error);
      addStatusMessage("Failed to save settings");
    } finally {
      isSaving.current = false;
    }
  }, [getPersistedState, addStatusMessage]);

  useEffect(() => {
    let cancelled = false;

    const initializeApplication = async () => {
      try {
        // Parse local state once and reuse it: the old code parsed the same
        // localStorage blob twice (once to restore, once to merge).
        const localState = readLocalPersistedState();
        restorePersistedState(localState);
        let persistedState = localState;
        try {
          const backendState =
            await invoke<Record<string, string>>("get_all_settings");
          persistedState = { ...localState, ...backendState };
        } catch (error) {
          console.warn("Backend settings unavailable; using local state:", error);
        }

        restorePersistedState(persistedState);
        hasRestoredSettings.current = true;
        if (cancelled) return;

        // These two don't depend on each other's results, so run them
        // concurrently instead of back to back — the media-tools check in
        // particular is a real network/subprocess round trip on the Rust
        // side and was previously the dominant cost in cold-start time.
        const [, mediaTools] = await Promise.all([
          pluginEngine.initialize(),
          ensurePermanentMediaPluginsAtStartup(),
        ]);
        if (!mediaTools.ready) {
          const missing = mediaTools.tools
            .filter((tool) => !tool.installed)
            .map((tool) => tool.id)
            .join(", ");
          addStatusMessage(
            `Automatic media-tool setup needs attention: ${missing || "unknown tools"}`,
          );
        } else {
          addStatusMessage(
            "FFmpeg, FFprobe, yt-dlp, MediaInfo, and MKVToolNix loaded",
          );
        }

        const appWindow = getCurrentWindow();
        await appWindow.setTitle("CinaVault Premium · Build 170");
      } catch (error) {
        console.error("Initialization error:", error);
        addStatusMessage("Failed to initialize application");
      }
    };

    void initializeApplication();
    return () => {
      cancelled = true;
    };
  }, [restorePersistedState, addStatusMessage]);

  useEffect(() => {
    return startAiMediaAutopilot({
      enabled: () =>
        useAppStore.getState().settings.ai_media_autopilot_enabled !== "false",
      addStatusMessage,
      setMediaItems,
      intervalMinutes: Number(settings.ai_media_autopilot_interval_minutes || 30),
    });
  }, [addStatusMessage, setMediaItems, settings.ai_media_autopilot_interval_minutes]);

  // Local AI vision: warm the bundled CLIP model once the UI is idle, then
  // check unverified posters in the background. No user input, no token.
  useEffect(() => {
    const timer = window.setTimeout(() => {
      void startPosterAutopilot().then((result) => {
        if (result && (result.verified.length > 0 || result.flagged.length > 0)) {
          addStatusMessage(
            `AI vision checked ${result.checked} posters: ${result.verified.length} confirmed, ${result.flagged.length} look mismatched.`,
          );
        }
      });
    }, 8000);
    return () => window.clearTimeout(timer);
  }, [addStatusMessage]);

  useEffect(() => {
    applyTheme(currentTheme);
  }, [currentTheme]);

  useEffect(() => {
    const timer = window.setTimeout(() => void saveState(), 1000);
    return () => window.clearTimeout(timer);
  }, [
    activeTab,
    currentTheme,
    sidebarCollapsed,
    settings,
    featureSettings,
    metadataProviders,
    scheduledTasks,
    cloudServices,
    libraryView,
    saveState,
  ]);

  const handleWheel = useCallback((event: WheelEvent<HTMLDivElement>) => {
    if (!(event.target instanceof Element)) return;
    const root = mainScrollRef.current;
    if (!root) return;
    const scrollable = findScrollableAncestor(event.target, root);
    const deltaPixels = getWheelDeltaPixels(
      event.deltaY,
      event.deltaMode,
      root.clientHeight,
    );

    if (!canScrollInDirection(scrollable, deltaPixels)) {
      const parentScroll = findScrollableAncestor(
        scrollable.parentElement || root,
        root,
      );
      if (canScrollInDirection(parentScroll, deltaPixels)) {
        parentScroll.scrollTop = getWheelScrolledTop(
          parentScroll.scrollTop,
          deltaPixels,
          parentScroll.scrollHeight,
          parentScroll.clientHeight,
        );
        event.preventDefault();
      }
    }
  }, []);

  const CurrentTabComponent = TAB_COMPONENTS[activeTab];

  return (
    <MotionConfig reducedMotion="user">
    <div className="app-shell cv-app min-h-screen overflow-hidden bg-[#02040a] text-cv-text">
      <ExperienceBackdrop />

      <motion.div
        className="cv-shell-frame"
        initial={{ opacity: 0, scale: 0.992 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.65, ease: [0.16, 1, 0.3, 1] }}
      >
        <Sidebar />

        <div data-testid="cinavault-permanent-media-plugins" style={{ display: "none" }}>
          {startupPluginsReady
            ? "Permanent media plugins ready"
            : "Permanent media plugins not ready"}
        </div>
        <div data-testid="cinavault-feature-suite" style={{ display: "none" }}>
          {featureCount} enabled media server features
        </div>
        <div data-testid="cinavault-proprietary-server" style={{ display: "none" }}>
          {serverName}
        </div>
        <div data-testid="cinavault-ai-media-agent" style={{ display: "none" }}>
          {AI_MEDIA_AGENT_ENABLED
            ? "AI Media Agent Enabled"
            : "AI Media Agent Disabled"}
        </div>

        <main className="cv-command-deck">
          <Header />

          <section className="cv-context-stage">
            <div className="relative z-10 grid min-h-[172px] grid-cols-1 items-end gap-5 p-5 lg:grid-cols-[minmax(0,1fr)_380px] lg:p-6">
              <motion.div
                key={`${activeTab}-title`}
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
              >
                <div className="cv-stage-kicker">
                  <Sparkles size={12} /> {activeTitle.eyebrow} / {activeTitle.mode}
                </div>
                <h1 className="cv-stage-title">{activeTitle.title}</h1>
                <p className="cv-stage-subtitle">{activeTitle.subtitle}</p>
              </motion.div>

              <div className="cv-stage-telemetry">
                <motion.button
                  type="button"
                  onClick={() =>
                    window.dispatchEvent(
                      new Event("cinavault:ai-autopilot-run"),
                    )
                  }
                  whileHover={{ y: -3, scale: 1.015 }}
                  whileTap={{ scale: 0.985 }}
                  className="cv-telemetry-card text-left"
                  title="Run AI Media Autopilot now"
                >
                  <BrainCircuit size={15} className="mb-2 text-fuchsia-300" />
                  <div className="cv-telemetry-value">
                    {aiAutopilotEnabled ? "Autonomous" : "Manual"}
                  </div>
                  <div className="cv-telemetry-label">AI media handling</div>
                </motion.button>

                <motion.div
                  whileHover={{ y: -3 }}
                  className="cv-telemetry-card"
                >
                  <Layers3 size={15} className="mb-2 text-cyan-200" />
                  <div className="cv-telemetry-value">{mediaItems.length}</div>
                  <div className="cv-telemetry-label">Loaded media cards</div>
                </motion.div>

                <motion.div
                  whileHover={{ y: -3 }}
                  className="cv-telemetry-card"
                >
                  <RadioTower size={15} className="mb-2 text-emerald-300" />
                  <div className="cv-telemetry-value">
                    <StatusBeacon
                      status={startupPluginsReady ? "online" : "syncing"}
                      label={startupPluginsReady ? "Live" : "Syncing"}
                    />
                  </div>
                  <div className="cv-telemetry-label">Service fabric</div>
                </motion.div>
              </div>
            </div>
          </section>

          <div
            ref={mainScrollRef}
            className="cv-workspace-scroll"
            onWheel={handleWheel}
          >
            <AnimatePresence mode="wait">
              <motion.section
                key={activeTab}
                initial={TAB_MOTION.initial}
                animate={TAB_MOTION.animate}
                exit={TAB_MOTION.exit}
                transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
                className="cv-workspace-panel"
                style={{ transformPerspective: 1200 }}
              >
                <span className="holo-route-veil" aria-hidden="true" />
                <Suspense
                  fallback={
                    <div
                      className="holo-grid"
                      role="status"
                      aria-label="Loading tab"
                    >
                      {Array.from({ length: 8 }).map((_, index) => (
                        <HoloSkeletonCard key={index} index={index} />
                      ))}
                    </div>
                  }
                >
                  {CurrentTabComponent ? (
                    <CurrentTabComponent />
                  ) : (
                    <div>Tab not found</div>
                  )}
                </Suspense>
              </motion.section>
            </AnimatePresence>
          </div>
        </main>
      </motion.div>

      <PaywallHost />
      <FirstRunSetup />
    </div>
    </MotionConfig>
  );
}
