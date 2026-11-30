import React, { useCallback, useEffect, useMemo, useState } from "react";
import fs from "node:fs";
import ShelfLink from "./components/ShelfLink.jsx";
import VerifyMark from "./components/VerifyMark.jsx";
import TopMenu, { applyFontSize } from "./top-menu/TopMenu.jsx";
import { getCatalog, getDiagram, getInfo, resetServer, setMode as setModeRequest, getTalkTrack } from "./lib/api.js";
import TalkTrackDialog from "./talk-track/TalkTrackDialog.jsx";
import ModeModal from "./mode-modal/ModeModal.jsx";
import HelpDialog from "./help-dialog/HelpDialog.jsx";
import { HELP_SECTIONS } from "./helpContent";

const LAB_VERSION = (() => { try { return JSON.parse(fs.readFileSync(new URL("../../package.json", import.meta.url), "utf8")).version || null; } catch { return null; } })();
import { boxesFromDiagram } from "./lib/diagram.js";
import { fill } from "./lib/fill.js";
import ScorecardTab from "./tabs/ScorecardTab.jsx";
import StoriesTab from "./tabs/StoriesTab.jsx";
import ProbeTab from "./tabs/ProbeTab.jsx";
import ClientsTab from "./tabs/ClientsTab.jsx";
import DiagramTab from "./tabs/DiagramTab.jsx";
import RawTab from "./tabs/RawTab.jsx";

export const TABS = [["scorecard", "Scorecard"], ["stories", "Stories"], ["probe", "Probe"], ["clients", "Clients"], ["diagram", "Diagram"], ["raw", "Raw"]];
// The Real-or-mock modal's lines (shared/mode-modal). Live is this lab's word for Real, and only the Probe tab goes live; the modal waits until the server has said which mode it is in.
const MODE_LINES = {
  mock: "Simulated (Mock mode). Targets are in-process mock MCP servers: no tenant, no real authorization server, no outbound network.",
  real: "Live mode. Only the Probe tab goes live: it sends read-only discovery requests, with no credentials, to the one URL you type (loopback only unless the host enabled external probing). Other tabs stay simulated.",
};
const LIVE_NOTE = "Live mode applies to the Probe tab. This tab still uses simulated in-process mock servers.";
const read = (k, d) => { try { return localStorage.getItem(k) ?? d; } catch { return d; } };
const write = (k, v) => { try { localStorage.setItem(k, v); } catch { /* not remembered */ } };
const tabFromHash = () => { const id = window.location.hash.replace(/^#\/?/, "").split("?")[0]; return TABS.some(([t]) => t === id) ? id : "scorecard"; };

export default function App() {
  const [catalog, setCatalog] = useState(null);
  const [loadError, setLoadError] = useState(null);
  const [tab, setTab] = useState(tabFromHash);
  const [theme, setTheme] = useState(() => (["light", "dark"].includes(read("conflab.theme", "")) ? read("conflab.theme", "") : "auto"));
  const [present, setPresent] = useState(() => read("conflab.present", "0") === "1");
  const [helpOpen, setHelpOpen] = useState(false);
  const [talkOpen, setTalkOpen] = useState(false);
  const [talk, setTalk] = useState([]);
  useEffect(() => { getTalkTrack().then((t) => setTalk(t.talkTrack ?? [])).catch(() => {}); }, []);
  const [mode, setModeState] = useState(() => (read("conflab.mode", "mock") === "live" ? "live" : "mock"));
  const [modeKnown, setModeKnown] = useState(false); // true once the server has answered; the modal shows nothing before that
  const [fontStep, setFontStep] = useState(() => { const f = read("conflab.font", "M"); return ["S", "M", "L"].includes(f) ? f : "M"; });

  // Rule 19: the toggle asks the server (server-side mode), then reloads the catalog so the mode follows.
  const setMode = useCallback((m) => {
    setModeRequest(m === "real" ? "real" : "mock").then((v) => {
      const next = v?.mode === "live" ? "live" : "mock";
      setModeState(next);
      setModeKnown(true);
      write("conflab.mode", next);
      getCatalog().then(setCatalog).catch(() => {});
    }).catch(() => {});
  }, []);
  const togglePresent = useCallback(() => setPresent((p) => { write("conflab.present", p ? "0" : "1"); return !p; }), []);

  useEffect(() => { getCatalog().then(setCatalog).catch((e) => setLoadError(e.message)); }, []);
  useEffect(() => { getInfo().then((i) => { setModeState((m) => i?.mode === "live" ? "live" : i?.mode === "mock" ? "mock" : m); if (i?.mode === "live" || i?.mode === "mock") setModeKnown(true); }).catch(() => {}); }, []);
  useEffect(() => { const on = () => setTab(tabFromHash()); window.addEventListener("hashchange", on); return () => window.removeEventListener("hashchange", on); }, []);
  useEffect(() => { if (theme === "auto") { try { localStorage.removeItem("conflab.theme"); } catch { /* not remembered */ } delete document.documentElement.dataset.theme; } else { try { localStorage.setItem("conflab.theme", theme); } catch { /* not remembered */ } document.documentElement.dataset.theme = theme; } }, [theme]);
  useEffect(() => { if (present) document.documentElement.dataset.present = "1"; else delete document.documentElement.dataset.present; }, [present]);
  useEffect(() => { applyFontSize(fontStep); write("conflab.font", fontStep); }, [fontStep]);
  useEffect(() => { document.documentElement.dataset.mode = mode; }, [mode]);

  // Presenter mode: P toggles, Esc leaves. Keys with Ctrl, Cmd or Alt held belong to the browser, and typing in a field is never a shortcut.
  useEffect(() => {
    const on = (e) => {
      if (e.ctrlKey || e.metaKey || e.altKey || e.defaultPrevented) return;
      const t = e.target;
      if (t && (/^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName) || t.isContentEditable)) return;
      if (e.key === "p" || e.key === "P") togglePresent();
      else if (e.key === "Escape") setPresent((p) => { if (p) write("conflab.present", "0"); return false; });
    };
    window.addEventListener("keydown", on);
    return () => window.removeEventListener("keydown", on);
  }, [togglePresent]);

  const modal = <ModeModal mode={!modeKnown ? null : mode === "live" ? "real" : "mock"} lines={MODE_LINES} storageKey="cas-mode" />;
  const skip = <a className="skip" href="#main" onClick={(e) => { e.preventDefault(); document.getElementById("main")?.focus(); }}>Skip to content</a>;
  if (loadError || !catalog) return (
    <>
      {skip}
      <main className="page" id="main" tabIndex={-1}>
        {loadError ? <p className="alert" role="alert">Could not reach the lab server: {loadError}</p> : <p className="muted" role="status">Loading the lab...</p>}
      </main>
      {modal}
    </>
  );
  return <>{skip}{modal}<Shell catalog={catalog} tab={tab} theme={theme} setTheme={setTheme} present={present} togglePresent={togglePresent} mode={mode} setMode={setMode} fontStep={fontStep} setFontStep={setFontStep} talkOpen={talkOpen} setTalkOpen={setTalkOpen} talk={talk} helpOpen={helpOpen} setHelpOpen={setHelpOpen} /></>;
}

function Shell({ catalog, tab, theme, setTheme, present, togglePresent, mode, setMode, fontStep, setFontStep, talkOpen, setTalkOpen, talk, helpOpen, setHelpOpen }) {
  const [vertical, setVertical] = useState(catalog.defaultVertical || catalog.verticals[0].id);
  const [card, setCard] = useState(null);
  const [scenarioId, setScenarioId] = useState(catalog.scenarios[0].id);
  const [scenarioRun, setScenarioRun] = useState(null);
  const [cursor, setCursor] = useState(-1);
  const [sim, setSim] = useState(-1);
  const [diagram, setDiagram] = useState(null);
  const [diagramError, setDiagramError] = useState(null);
  const [boxes, setBoxes] = useState([]);
  const [resetNote, setResetNote] = useState("");

  // The diagram is diagram-studio/1 data, loaded by name from the server (rule 17).
  useEffect(() => {
    let live = true;
    getDiagram(catalog.diagrams[0]).then((d) => { if (live) { setDiagram(d); setBoxes(boxesFromDiagram(d)); } }, (e) => { if (live) setDiagramError(e.message); });
    return () => { live = false; };
  }, [catalog]);

  const cast = useMemo(() => catalog.verticals.find((v) => v.id === vertical)?.cast || {}, [catalog, vertical]);
  const pickVertical = useCallback((id) => { setVertical(id); setScenarioRun(null); setCursor(-1); }, []);
  const resetBoxes = useCallback(() => setBoxes(boxesFromDiagram(diagram)), [diagram]);
  const resetAll = useCallback(async () => {
    try {
      await resetServer();
      setCard(null); setScenarioRun(null); setCursor(-1); setSim(-1); resetBoxes();
      setResetNote("Reset: the scorecard, the story run and the diagram are back to their starting state, and the boxes are back in their starting positions.");
    } catch (e) { setResetNote(`Reset failed: ${e.message}`); }
  }, [resetBoxes]);

  const setThemePersist = (t) => { setTheme(t); };
  const go = (id) => { window.location.hash = `#/${id}`; };

  const app = { catalog, cast, vertical, card, setCard, scenarioId, setScenarioId, scenarioRun, setScenarioRun, cursor, setCursor, sim, setSim, boxes, setBoxes, diagram, diagramError, resetBoxes, theme, present, mode, setMode, go };
  const Panel = { scorecard: ScorecardTab, stories: StoriesTab, probe: ProbeTab, clients: ClientsTab, diagram: DiagramTab, raw: RawTab }[tab];

  return (
    <>
      <header className="shell-bar">
        <span className="shell-brand">
          <span className="shell-logo" aria-hidden="true">AUTH</span>
          <h1>MCP Auth Conformance LAB</h1>
          {mode === "live"
            ? <span className="shell-badge shell-badge--real" data-testid="mode-badge">Live</span>
            : <span className="shell-badge" data-testid="mode-badge">Mock</span>}
        </span>
        <nav className="shell-nav" aria-label="Sections">
          {TABS.map(([id, label]) => (
            <a key={id} href={`#/${id}`} aria-current={id === tab ? "page" : undefined} onClick={(e) => { e.preventDefault(); go(id); }}>{label}</a>
          ))}
        </nav>
        <TopMenu
          mode={{ value: mode === "live" ? "real" : "mock", onChange: setMode, realAvailable: true }}
          vertical={{ value: vertical, onChange: pickVertical, options: catalog.verticals.map((v) => v.id) }}
          theme={{ value: theme, onChange: setThemePersist }}
          fontSize={{ value: fontStep, onChange: setFontStep }}
          present={{ active: present, onToggle: togglePresent, label: "Present (P)" }}
          talkTrack={{ active: talkOpen, onToggle: () => setTalkOpen((v) => !v) }}
          help={{ onClick: () => setHelpOpen(true), title: "What this lab is, and what is simulated" }}
          version={LAB_VERSION}
          onReset={resetAll}
        >
          <ShelfLink />
          <VerifyMark id="mcp-auth-conformance-lab" />
        </TopMenu>
      </header>
      <main className="page" id="main" tabIndex={-1}>
        <p className="muted reset-note" role="status" data-testid="reset-note">{resetNote}</p>
        <div id={`panel-${tab}`}>
          <p className="lede" data-admin-only>{fill("Score {{server}} for {{org}} against the MCP authorization expectations, with the evidence, the severity, a fix and the spec behind every check. Switch the persona to change the cast.", cast)}</p>
          {mode === "live" && tab !== "probe" && <p className="note" data-testid="live-note">{LIVE_NOTE}</p>}
          <Panel app={app} />
        </div>
      </main>
      <TalkTrackDialog isOpen={talkOpen} onClose={() => setTalkOpen(false)} talk={talk} />
      <HelpDialog isOpen={helpOpen} onClose={() => setHelpOpen(false)} sections={HELP_SECTIONS} docsUrl="https://github.com/curtismu7/mcp-auth-conformance-LAB#readme" />

    </>
  );
}
