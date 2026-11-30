// What the Help dialog says. Plain, and as hedged as the rest of the lab (rule 2): what was measured, what is simulated, what is UNVERIFIED.
export const HELP_SECTIONS = [
  {
    heading: "What this lab is",
    body: "A scorecard for MCP authorization conformance: point it at an MCP server and each check reports what was seen (evidence), whether the rule is a MUST or a SHOULD, how severe a failure is, a fix, and the spec clause behind it. A second part is a sourced reference for what clients like ChatGPT need to connect (discovery, DCR or CIMD, PKCE), with every line marked verified or UNVERIFIED. It is a Tester-tier lab: it probes and scores, it does not enforce anything."
  },
  {
    heading: "Measured vs simulated vs UNVERIFIED",
    body: [
      "Mock mode (default) is fully simulated: the targets are in-process mock MCP servers with selectable defects (one good server and 17 ways to break it). No tenant, no real authorization server, no outbound network; tokens are opaque strings the mock issues.",
      "Live mode (owner-run) goes live only on the Probe tab, with read-only discovery requests against one URL you type; loopback by default, and a pass proves the discovery documents and 401 challenge look right — checks needing a token or client registration show NOT TESTED, never guessed.",
      "Scoring is mechanical (MUST 3, SHOULD 2, MAY 0, warnings half credit), but the checks themselves are this lab's reading of the specs; treat the spec links as the authority."
    ]
  },
  {
    heading: "How to use the page",
    body: [
      "Tabs across the header: Scorecard, Stories, Probe, Clients, Diagram, Raw. Scorecard is the default view of the 17 checks. Stories pick a vertical pack (banking, travel, retail) and fill the cast. Probe is the only tab that can go live.",
      "The top menu has the Mock | Live mode toggle, a vertical picker, theme and font-size controls, Present (P) for presenter mode (Esc leaves), a Talk track button that opens the talk-track dialog, Help, the version, and Reset.",
      "The page opens on a MOCK or REAL modal that says which mode you are in (it shows again when you switch), and the mode chip in the header always shows it; in Live mode the non-Probe tabs show a note that they still use the simulated mock servers."
    ]
  },
  {
    heading: "Mode honesty",
    body: "Mock is the default and needs no setup. Live is owner-run and narrowly scoped: one origin, https (or http for loopback), no credentials sent, private and metadata addresses refused, and external probing only if the host owner enables it. The toggle is remembered in this browser, and the server's own gates apply to every probe however it is sent."
  },
  {
    heading: "What this lab is not",
    body: "It does not fix, configure or enforce anything — it reports. A green Scorecard against the mock proves the mock passes, not that any real server is safe. And a probe pass covers discovery and the 401 challenge only; token-issuance and client-registration behaviour are NOT TESTED here."
  }
];
