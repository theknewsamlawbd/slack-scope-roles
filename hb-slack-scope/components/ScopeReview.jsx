"use client";

import React, { useState, useEffect, useMemo, useCallback } from "react";
import {
  Plus, Pencil, Check, X, Trash2, ChevronDown, ChevronRight, Users,
  ListChecks, Download, RotateCcw, Save, Building2, Briefcase, Star,
  AlertCircle, FileText, Clock, DollarSign,
} from "lucide-react";

const HIKE2_LOGO = "/hike2-mark.png";

const C = {
  ink: "#1B1B1B",
  hbOrange: "#E35205",
  h2Orange: "#F26424",
  green: "#9AC156",
  greenDk: "#5B8A2D",
  paper: "#FBFAF7",
  card: "#FFFFFF",
  line: "#E8E4DC",
  lineDk: "#D6D0C4",
  muted: "#6B6459",
  faint: "#9A9286",
};

const SIDE_STYLE = {
  Attorney: { bg: "#FCEFE7", fg: "#B8430A", label: "Attorney" },
  Administrative: { bg: "#EEF4E6", fg: "#4A7320", label: "Administrative" },
  Hybrid: { bg: "#FBF3E2", fg: "#9A6B12", label: "Attorney + Admin" },
  Leadership: { bg: "#1B1B1B", fg: "#FFFFFF", label: "Leadership" },
};

// ---- storage layer: localStorage with in-memory fallback ----
const mem = {};
const store = {
  async get(k) {
    try {
      const v = typeof window !== "undefined" ? window.localStorage.getItem(k) : null;
      return v != null ? v : (k in mem ? mem[k] : null);
    } catch { return k in mem ? mem[k] : null; }
  },
  async set(k, v) {
    mem[k] = v;
    try { if (typeof window !== "undefined") window.localStorage.setItem(k, v); } catch {}
  },
};
const KEY = "hb_slack_scope_v1";
const TKEY = "hb_slack_team_notes_v1";

// Scope data derived from the SOW + Estimation Worksheet
const INITIAL_PHASES = [
  {
    id: "plan",
    name: "Plan",
    blurb: "Align the firm and HIKE2 on objectives, governance ownership, and access before any build begins.",
    items: [
      {
        id: "plan-1",
        name: "Project Kickoff",
        sub: "Stakeholder alignment",
        scope: "Align on project objectives, success criteria, roles, and communication cadence. Identify governance owners across IT, HR, Marketing, and BD. Establish decision-making authority for workspace design.",
        assumptions: "Governance owners identified across IT, HR, Marketing, and BD.",
      },
      {
        id: "plan-2",
        name: "Environment Access",
        sub: "Provisioning & tools setup",
        scope: "Provision HIKE2 team access to the Slack workspace and Azure AD. Confirm iManage admin contact. Establish project workspace, shared documentation, and status reporting structure.",
        assumptions: "Firm provides timely admin access to Slack, Azure AD, and an iManage admin contact.",
      },
    ],
  },
  {
    id: "analyze",
    name: "Analyze",
    blurb: "Inventory the current Hub, forms, and communication patterns to define exactly what migrates, transforms, or retires.",
    items: [
      {
        id: "an-1",
        name: "Current State Assessment",
        sub: "SharePoint intranet inventory",
        scope: "Inventory SharePoint intranet pages, content types, navigation, and ownership. Document iManage links and identify which are deep links vs. embedded content. Flag stale or unowned content for decommission.",
        assumptions: "Firm provides read access to the existing Hub and a point of contact per major section.",
      },
      {
        id: "an-2",
        name: "Process & Forms Discovery",
        sub: "Form and workflow mapping",
        scope: "Identify all forms hosted on the intranet and document the downstream processes each triggers. Determine which can be replaced by Workflow Builder, which stay in SharePoint, and which require further scoping.",
        assumptions: "Form owners available to confirm downstream process behavior.",
      },
      {
        id: "an-3",
        name: "Communication Patterns",
        sub: "Email & distribution group audit",
        scope: "Document existing email distribution lists, shared inboxes, and communication flows that Slack channels will replace or supplement. Captures the baseline of how people actually communicate today.",
        assumptions: "Distribution list and shared inbox inventory available from IT.",
      },
      {
        id: "an-4",
        name: "Content Ownership",
        sub: "Migration readiness",
        scope: "Facilitated working session with Hub page owners across IT, Marketing, sections, and committees to confirm what gets migrated to Slack, what gets decommissioned, and who maintains it post-launch. Output is a signed-off content ownership register that gates canvas build work.",
        assumptions: "Content ownership register signed off before build begins.",
      },
    ],
  },
  {
    id: "design",
    name: "Design",
    blurb: "Set the channel taxonomy, intranet-replacement mapping, and enablement plan — the blueprints that gate the build.",
    items: [
      {
        id: "de-1",
        name: "Channel Architecture",
        sub: "Taxonomy & governance rules",
        scope: "Define channel taxonomy, naming conventions, default channel assignments by department and office, and channel creation and archival policy. Output is a signed-off channel design document.",
        assumptions: "Signed-off channel design document required before build.",
      },
      {
        id: "de-2",
        name: "Intranet Replacement Mapping",
        sub: "Content disposition",
        scope: "Categorize each intranet section as replaced by a Slack channel, surfaced via canvas or bookmarks, migrated to a linked SharePoint page, or decommissioned. Drives canvas and bookmark build scope.",
        assumptions: "Section owners available to confirm disposition decisions.",
      },
      {
        id: "de-3",
        name: "Enablement Design",
        sub: "Training & comms plan",
        scope: "Design role-based training tracks, communication wave plan, champion program structure, and adoption metrics framework. Output is a change management plan approved by stakeholders before build begins.",
        assumptions: "Change management plan approved by stakeholders before build.",
      },
    ],
  },
  {
    id: "build",
    name: "Build & Train",
    blurb: "Configure the workspace, security, integrations, and content; develop and deliver role-based enablement.",
    items: [
      {
        id: "bu-1",
        name: "Authentication & SSO",
        sub: "Azure AD SAML setup",
        scope: "Connect Slack to Azure AD via SAML 2.0. Enforces MFA, controls workspace access, and ties user status to directory.",
        assumptions: "Azure AD is the IdP; best-case configuration.",
      },
      {
        id: "bu-2",
        name: "Retention & Compliance",
        sub: "Policy configuration",
        scope: "Configure message retention policies by channel type per Legal and IT sign-off. Standard law firm obligations applied.",
        assumptions: "No custom DLP tool assumed.",
      },
      {
        id: "bu-3",
        name: "Access Controls",
        sub: "Workspace permissions",
        scope: "Lock workspace to firm email domain, define guest access policy, configure who can create channels and install apps.",
        assumptions: "Guest access assumed off unless firm directs otherwise.",
      },
      {
        id: "bu-4",
        name: "User Provisioning",
        sub: "Azure AD SCIM provisioning",
        scope: "Configure SCIM provisioning via Azure AD to automate user account creation, profile population, and deactivation. Profile fields standardized: practice group, office, title, phone. Ties user lifecycle to HR system status.",
        assumptions: "Provisioning covers ~425 users; Azure AD is source of truth.",
      },
      {
        id: "bu-5",
        name: "User Groups",
        sub: "Group configuration",
        scope: "Create user groups mirroring firm structure across practice groups, offices, departments, and committees. Groups drive @mentions, channel membership, and auto-join logic. Reflects the breadth of the Hub's taxonomy: 20+ sections, multiple offices, and a committee structure including task forces, affinity networks, and legal networks.",
        assumptions: "Firm org structure and committee list confirmed in discovery.",
      },
      {
        id: "bu-6",
        name: "Default Channel Assignment",
        sub: "Auto-join configuration",
        scope: "Configure which channels each user is auto-joined to at account creation based on department and office group membership.",
        assumptions: "Default channel matrix approved in channel design document.",
      },
      {
        id: "bu-7",
        name: "Channel Seeding",
        sub: "Create & configure channels",
        scope: "Create all channels per approved taxonomy. Apply posting restrictions to announcement channels. Configure channel descriptions and topics.",
        assumptions: "Taxonomy signed off before seeding begins.",
      },
      {
        id: "bu-8",
        name: "Canvas & Bookmarks",
        sub: "Department home pages",
        scope: "Build Slack Canvases and bookmark sets across all channels required to replicate the Hub's navigation. Includes firm-wide channels (announcements, firm news, events, featured stories), department/team channels (rosters, contact info, resource links, forms, templates), office channels (local info, Maptician, travel resources, conference room booking), section channels, and committee/affinity network channels. Bookmarks surface iManage links, policy folders, and external system links (ADP, Concur, billing rates).",
        assumptions: "Content ownership register and disposition mapping complete. Firm contributes content per the collaborative build model.",
      },
      {
        id: "bu-9",
        name: "O365 Connector",
        sub: "OOTB install & config",
        scope: "Install and configure the Slack-M365 connector. Surfaces Outlook calendar in Slack, enables file previews for OneDrive and SharePoint links. No custom development.",
        assumptions: "M365 tenant admin available to authorize the connector.",
      },
      {
        id: "bu-10",
        name: "iManage App",
        sub: "OOTB install & config",
        scope: "Configure iManage integration via API connector or surfacing deep links as channel bookmarks. Integration method confirmed during discovery. Requires coordination with iManage admin.",
        assumptions: "iManage integration method confirmed in discovery.",
      },
      {
        id: "bu-11",
        name: "Workflow Builder",
        sub: "OOTB automation",
        scope: "Configure Workflow Builder automations across use cases from discovery: new-user onboarding flows, intake forms replacing select Hub forms (E-Discovery request, new publication submission, charitable sponsorship request, marketing team request routing), scheduled reminders (open enrollment, evaluation season, CLE deadlines), and channel-based notification routing to replace distribution-list email patterns.",
        assumptions: "Each workflow designed, built, and UAT'd against the process it replaces.",
      },
      {
        id: "bu-12",
        name: "Champion Program",
        sub: "Pre-launch alignment",
        scope: "Brief practice group and department champions before firm-wide rollout. Attorneys respond to peer influence; this is the primary adoption lever.",
        assumptions: "Firm identifies and commits champions across practice groups and departments.",
      },
      {
        id: "bu-13",
        name: "Communication Plan Execution",
        sub: "Pre-launch comms",
        scope: "Execute multi-wave pre-launch communications covering what Slack replaces, what it does not replace, and why the firm is moving. Addresses the 'why' before it surfaces in a partner meeting.",
        assumptions: "Marketing/Comms partners on message and timing.",
      },
      {
        id: "bu-14",
        name: "Role-Based Training Delivery",
        sub: "Three tracks",
        scope: "Attorney track: mobile app, @mentions, finding information in channels, minimal friction. Staff track: functional use. Admin track: workspace management, provisioning, app governance.",
        assumptions: "Firm schedules and attends training sessions per track.",
      },
      {
        id: "bu-15",
        name: "Training Materials",
        sub: "Content development",
        scope: "Develop recorded walkthroughs, quick reference guides, and a dedicated #slack-help channel used as the ongoing resource hub.",
        assumptions: "Firm reviews and approves materials before distribution.",
      },
      {
        id: "bu-16",
        name: "Zoom",
        sub: "OOTB install & config",
        scope: "Install and configure the Zoom app for Slack. Enables launching Zoom meetings directly from channels and DMs, replacing platform toggling. Identified as a firm success criterion.",
        assumptions: "Zoom admin available to authorize the app.",
      },
      {
        id: "bu-17",
        name: "Channel Governance",
        sub: "Policy design & documentation",
        scope: "Define and document firm-wide channel governance covering creation rights, approval workflow for new channels, posting permissions by channel type, muting rules for announcement channels, and notification behavior. Output is a governance document distributed at launch and enforced via admin settings.",
        assumptions: "Developed collaboratively with firm stakeholders before go-live.",
      },
      {
        id: "bu-18",
        name: "Ethical Walls",
        sub: "Identity & access integration",
        scope: "Configure Slack to inherit ethical wall access controls from the firm's identity or federation software. Includes discovery of current tooling (Intapp or equivalent), coordination with IT on integration path, and configuration of workspace permissions to enforce wall inheritance.",
        assumptions: "Integration method and configuration confirmed during technical discovery with IT.",
      },
      {
        id: "bu-19",
        name: "User Profiles",
        sub: "Profile field design & configuration",
        scope: "Design and configure Slack profile fields to replicate and extend people-search: practice group, office, section, title, secretary assignment, phone, and attorney specializations. Replaces the Hub's HRIS-connected staff directory. Population sourced from HRIS via SCIM where mappable.",
        assumptions: "HRIS field mapping confirmed; remaining fields documented for manual maintenance.",
      },
      {
        id: "bu-20",
        name: "Slackbot / Slack AI Config",
        sub: "AI search & retrieval setup",
        scope: "Configure Slack AI to answer natural-language queries grounded in firm content: policy lookup, holiday calendar, attorney bios, office information. Respects existing channel permissions; responses cite source content.",
        assumptions: "Firm content surfaced in Slack is current and authoritative.",
      },
    ],
  },
  {
    id: "test",
    name: "Test",
    blurb: "Validate configuration, integrations, and a structured pilot before any firm-wide provisioning.",
    items: [
      {
        id: "te-1",
        name: "Configuration Validation",
        sub: "Verify against design specs",
        scope: "Verify SSO authentication, retention policies, access controls, default channel assignments, and user group memberships against design specifications. Executed in a test user cohort before firm-wide provisioning.",
        assumptions: "Test cohort available across representative roles.",
      },
      {
        id: "te-2",
        name: "Integration Testing",
        sub: "End-to-end validation",
        scope: "Validate O365 connector, iManage app, and Workflow Builder automations end-to-end. Confirm form submissions route correctly and iManage document links resolve as expected.",
        assumptions: "Integration accounts and test documents provisioned.",
      },
      {
        id: "te-3",
        name: "User Acceptance Testing (UAT)",
        sub: "Structured pilot",
        scope: "Run a structured pilot with a representative cohort (IT, one practice group, one admin team) prior to firm-wide launch. Captures usability feedback and surfaces configuration gaps before full rollout.",
        assumptions: "Pilot cohort committed to a defined testing window.",
      },
    ],
  },
  {
    id: "deploy",
    name: "Deploy",
    blurb: "Roll out firm-wide, run hypercare, and hand over a documented, self-sufficient admin capability.",
    items: [
      {
        id: "dep-1",
        name: "Deployment",
        sub: "Firm-wide rollout",
        scope: "Execute phased or full firm-wide user provisioning, channel membership assignment, and go-live announcement. Coordinate with IT and HR on timing relative to any SharePoint decommission steps.",
        assumptions: "Go-live date agreed and communicated firm-wide.",
      },
      {
        id: "dep-2",
        name: "Go-Live Support",
        sub: "Hypercare period",
        scope: "Staff the #slack-help channel and run office hours for 2–4 weeks post-launch. Track adoption metrics against the 30/60/90-day baseline: DAU/MAU, active accounts, email volume trend.",
        assumptions: "Firm admins shadow hypercare to build internal capability.",
      },
      {
        id: "dep-3",
        name: "Handover",
        sub: "Admin runbook & close-out",
        scope: "Deliver workspace runbook covering settings, taxonomy decisions, naming conventions, provisioning procedures, and retention policies. Train internal workspace admin. Conduct formal project close-out.",
        assumptions: "Firm designates a permanent internal workspace admin.",
      },
    ],
  },
];

const PHASE_GROUPS = [
  { label: "Plan & Design", hours: 340, fees: 55350, phases: ["plan", "analyze", "design"] },
  { label: "Build & Train", hours: 590, fees: 140400, phases: ["build"] },
  { label: "Test & Deploy", hours: 220, fees: 64800, phases: ["test", "deploy"] },
];

// Firm-side involvement recommendation — Hanson Bridgett (~450 employees)
const TEAM_GROUPS = [
  {
    id: "sponsor",
    name: "Executive Sponsor & Steering",
    color: "#E35205",
    purpose: "Owns the mandate, clears blockers, and signals firm-wide that Slack is the new way of working — not an IT pilot.",
    roles: [
      {
        id: "sp-1",
        title: "Executive Sponsor",
        who: "Managing Partner / COO",
        side: "Leadership",
        commitment: "Low (2–3 hrs/mo)",
        why: "Greenfield firm-wide rollout replacing the intranet is a change-management effort first and a technology effort second. Visible partner-level ownership is the single biggest predictor of attorney adoption.",
        responsibilities: ["Approve scope, budget, and go-live date", "Resolve cross-department conflicts", "Reinforce the 'why' at firm meetings"],
      },
      {
        id: "sp-2",
        title: "Project Sponsor / Steering Lead",
        who: "Director of Operations or CIO",
        side: "Leadership",
        commitment: "Medium (3–4 hrs/wk)",
        why: "Day-to-day owner of firm-side decisions and the single throat-to-choke for HIKE2. Keeps governance moving so signed-off gates (content register, channel design, change plan) don't stall the build.",
        responsibilities: ["Chair the steering cadence", "Own the decision log and sign-offs", "Marshal SMEs and champions on schedule"],
      },
    ],
  },
  {
    id: "core",
    name: "Core Project Team",
    color: "#1B1B1B",
    purpose: "The working team in the room with HIKE2 every week. Small, empowered, and accountable for delivery.",
    roles: [
      {
        id: "co-1",
        title: "Project Manager / Coordinator",
        who: "IT PMO or Operations Manager",
        side: "Administrative",
        commitment: "High (8–10 hrs/wk)",
        why: "Coordinates scheduling, logistics, and internal communications across 450 people. Mirrors the HIKE2 PM and keeps the firm side responsive.",
        responsibilities: ["Schedule sessions and training", "Track firm-side action items", "Coordinate champion logistics"],
      },
      {
        id: "co-2",
        title: "Technical Lead / Workspace Admin",
        who: "Senior IT / Systems Administrator",
        side: "Administrative",
        commitment: "High (8–10 hrs/wk)",
        why: "Owns Azure AD, SCIM provisioning, SSO, and the iManage and ethical-wall integration paths. Becomes the permanent internal Slack admin at handover — so they must be hands-on from discovery forward.",
        responsibilities: ["Provide and validate access (Slack, Azure AD, iManage)", "Own SSO/SCIM and integration testing", "Inherit the admin runbook at handover"],
      },
      {
        id: "co-3",
        title: "Information Governance / Records Lead",
        who: "Director of Records or GC delegate",
        side: "Hybrid",
        commitment: "Medium (2–3 hrs/wk)",
        why: "Retention policy, ethical walls, and channel governance carry real professional-responsibility weight at a law firm. This role signs off on what HIKE2 configures.",
        responsibilities: ["Approve retention and access policies", "Confirm ethical-wall requirements", "Sign off on channel governance"],
      },
    ],
  },
  {
    id: "sme",
    name: "Subject-Matter Experts (SMEs)",
    color: "#5B8A2D",
    purpose: "Department owners who know how their teams actually work and what lives on their Hub pages today. Engaged in discovery, mapping, and content build — not full-time.",
    roles: [
      {
        id: "sme-1",
        title: "HR / Talent SME",
        who: "HR Director or HRIS Owner",
        side: "Administrative",
        commitment: "Medium (discovery + build)",
        why: "Owns HRIS data that feeds Slack profiles and provisioning, plus onboarding flows, open-enrollment reminders, and evaluation-season comms moving to Workflow Builder.",
        responsibilities: ["Confirm HRIS-to-profile field mapping", "Define onboarding and reminder workflows", "Own people-directory requirements"],
      },
      {
        id: "sme-2",
        title: "Marketing / BD SME",
        who: "CMO or Marketing Manager",
        side: "Administrative",
        commitment: "Medium (discovery + build)",
        why: "Owns firm news, events, featured stories, and the marketing/publication request forms. The intranet's most content-heavy sections are theirs.",
        responsibilities: ["Disposition firm-news and events content", "Define marketing/publication intake forms", "Shape pre-launch communications"],
      },
      {
        id: "sme-3",
        title: "Practice Group SMEs (2–3)",
        who: "Attorney + Practice Group Manager per major group",
        side: "Attorney",
        commitment: "Low (discovery + pilot)",
        why: "Attorneys must see their own world reflected in the channel taxonomy and section pages. Pulling 2–3 representative groups (e.g., Litigation, Corporate, a specialty practice) keeps the design grounded in real attorney workflows.",
        responsibilities: ["Validate channel taxonomy for their group", "Confirm section-page content needs", "Anchor the UAT pilot cohort"],
      },
      {
        id: "sme-4",
        title: "Office / Facilities SME",
        who: "Office Manager (per primary office)",
        side: "Administrative",
        commitment: "Low (discovery)",
        why: "Office channels carry local info, Maptician, travel resources, and conference-room booking. Multi-office firms need a voice per major location so local content isn't lost.",
        responsibilities: ["Provide office-channel content", "Confirm local resource links", "Represent location-specific needs"],
      },
      {
        id: "sme-5",
        title: "Legal Admin / Secretarial SME",
        who: "Senior Legal Administrative Assistant",
        side: "Administrative",
        commitment: "Low (discovery + pilot)",
        why: "Legal admins and secretaries are the heaviest day-to-day intranet users and the secretary-assignment relationship is core to the people-directory use case. Their adoption makes or breaks attorneys'.",
        responsibilities: ["Validate the staff/admin training track", "Confirm secretary-assignment profile fields", "Join the admin-team pilot"],
      },
    ],
  },
  {
    id: "champions",
    name: "Champion Network",
    color: "#9AC156",
    purpose: "The firm's primary adoption lever. A distributed network of peers — across practices, offices, and staff — who model usage and field questions locally before and after launch.",
    roles: [
      {
        id: "ch-1",
        title: "Attorney Champions",
        who: "1–2 respected attorneys per practice group",
        side: "Attorney",
        commitment: "Low (briefings + launch)",
        why: "Attorneys adopt through peer influence, not mandates. A partner or senior associate who uses Slack visibly moves a practice group faster than any training session.",
        responsibilities: ["Model usage in their group", "Field peer questions at launch", "Relay friction back to the core team"],
      },
      {
        id: "ch-2",
        title: "Administrative Champions",
        who: "Champions across HR, Marketing, Finance, Records, IT, and secretarial pools",
        side: "Administrative",
        commitment: "Low (briefings + launch)",
        why: "Administrative professionals are early, daily adopters whose fluency pulls the rest of the firm along. Representation across every back-office function ensures no team feels overlooked.",
        responsibilities: ["Champion within their department", "Support hypercare in #slack-help", "Surface departmental use cases"],
      },
    ],
  },
];

const TEAM_PRINCIPLES = [
  "Empowered, not large: a small core team that can make decisions beats a big committee that can't.",
  "Both sides of the firm: attorneys and administrative professionals are represented at every layer — sponsor, SME, and champion.",
  "SMEs are part-time: department owners engage in discovery, mapping, and content build, not the full timeline.",
  "Champions are the adoption engine: the network is broad by design and spans practices, offices, and staff functions.",
  "One permanent admin: the internal workspace admin is hands-on from day one so the firm is self-sufficient at handover.",
];


// ============ APP ============
export default function ScopeReview() {
  const [tab, setTab] = useState("scope");
  const [phases, setPhases] = useState(INITIAL_PHASES);
  const [loaded, setLoaded] = useState(false);
  const [saving, setSaving] = useState(false);
  const [savedAt, setSavedAt] = useState(null);

  useEffect(() => {
    (async () => {
      const raw = await store.get(KEY);
      if (raw) {
        try { setPhases(JSON.parse(raw)); } catch {}
      }
      setLoaded(true);
    })();
  }, []);

  const persist = useCallback(async (next) => {
    setPhases(next);
    setSaving(true);
    await store.set(KEY, JSON.stringify(next));
    setSaving(false);
    setSavedAt(new Date());
  }, []);

  const resetAll = useCallback(async () => {
    if (!window.confirm("Reset all scope edits back to the original SOW? This cannot be undone.")) return;
    await persist(INITIAL_PHASES);
  }, [persist]);

  const totals = useMemo(() => {
    let lines = 0;
    phases.forEach((p) => (lines += p.items.length));
    return { lines, phases: phases.length };
  }, [phases]);

  return (
    <div style={{ minHeight: "100vh", background: C.paper, color: C.ink,
      fontFamily: "'Calibri','Segoe UI',system-ui,sans-serif" }}>
      <style>{globalCSS}</style>
      <Header tab={tab} setTab={setTab} saving={saving} savedAt={savedAt} />
      <main style={{ maxWidth: 1120, margin: "0 auto", padding: "0 24px 80px" }}>
        {!loaded ? (
          <div style={{ padding: 80, textAlign: "center", color: C.muted }}>Loading working copy…</div>
        ) : tab === "scope" ? (
          <ScopeView phases={phases} persist={persist} resetAll={resetAll} totals={totals} />
        ) : (
          <TeamView />
        )}
      </main>
      <footer style={{ borderTop: `1px solid ${C.line}`, padding: "20px 24px",
        textAlign: "center", color: C.faint, fontSize: 12 }}>
        Confidential · Prepared by HIKE2 for Hanson Bridgett LLP · Slack Implementation · Statement of Work 2.0
      </footer>
    </div>
  );
}

// ============ HEADER ============
function Header({ tab, setTab, saving, savedAt }) {
  return (
    <header style={{ background: C.card, borderBottom: `1px solid ${C.line}`,
      position: "sticky", top: 0, zIndex: 50, boxShadow: "0 1px 0 rgba(0,0,0,0.02)" }}>
      <div style={{ maxWidth: 1120, margin: "0 auto", padding: "16px 24px",
        display: "flex", alignItems: "center", justifyContent: "space-between", gap: 16, flexWrap: "wrap" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
          <img src={HIKE2_LOGO} alt="HIKE2" style={{ height: 34, width: "auto" }} />
          <div style={{ width: 1, height: 34, background: C.lineDk }} />
          <div style={{ display: "flex", flexDirection: "column", lineHeight: 1.1 }}>
            <span style={{ fontFamily: "Georgia,serif", fontSize: 20, fontWeight: 700,
              letterSpacing: "-0.01em", color: C.hbOrange }}>
              Hanson Bridgett <span style={{ color: C.ink, fontWeight: 400, fontSize: 14 }}>LLP</span>
            </span>
            <span style={{ fontSize: 11, color: C.muted, letterSpacing: "0.04em", textTransform: "uppercase" }}>
              Slack Implementation · Scope Review
            </span>
          </div>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          <span style={{ fontSize: 11, color: saving ? C.h2Orange : C.faint, display: "flex",
            alignItems: "center", gap: 5, minWidth: 96, justifyContent: "flex-end" }}>
            {saving ? (<><Save size={13} /> Saving…</>) :
             savedAt ? (<><Check size={13} color={C.greenDk} /> Saved</>) :
             (<><Check size={13} /> All changes saved</>)}
          </span>
          <nav style={{ display: "flex", gap: 4, background: C.paper, padding: 4,
            borderRadius: 10, border: `1px solid ${C.line}` }}>
            <TabBtn active={tab === "scope"} onClick={() => setTab("scope")} icon={<ListChecks size={15} />}>
              Scope
            </TabBtn>
            <TabBtn active={tab === "team"} onClick={() => setTab("team")} icon={<Users size={15} />}>
              Who's Involved
            </TabBtn>
          </nav>
        </div>
      </div>
    </header>
  );
}

function TabBtn({ active, onClick, icon, children }) {
  return (
    <button onClick={onClick} className="tabbtn" style={{
      display: "flex", alignItems: "center", gap: 7, padding: "8px 16px",
      borderRadius: 7, border: "none", cursor: "pointer", fontSize: 14, fontWeight: 600,
      background: active ? C.ink : "transparent", color: active ? "#fff" : C.muted,
      transition: "all .15s" }}>
      {icon}{children}
    </button>
  );
}

// ============ SCOPE VIEW ============
function ScopeView({ phases, persist, resetAll, totals }) {
  const groupFor = (phaseId) => PHASE_GROUPS.find((g) => g.phases.includes(phaseId));

  const updateItem = (phaseId, itemId, patch) => {
    persist(phases.map((p) => p.id !== phaseId ? p : {
      ...p, items: p.items.map((it) => it.id === itemId ? { ...it, ...patch } : it),
    }));
  };
  const deleteItem = (phaseId, itemId) => {
    persist(phases.map((p) => p.id !== phaseId ? p : {
      ...p, items: p.items.filter((it) => it.id !== itemId),
    }));
  };
  const addItem = (phaseId, item) => {
    persist(phases.map((p) => p.id !== phaseId ? p : { ...p, items: [...p.items, item] }));
  };

  return (
    <div>
      <IntroBand
        eyebrow="Detailed Scope of Work · Line by Line"
        title="Review, refine, and confirm the engagement scope together"
        body="This is the working copy of the Slack implementation scope. Edit any line, add scope the firm needs, or flag items for discussion — every change is saved automatically so we can pick up exactly where we left off. The structure follows the five-phase delivery model in Statement of Work 2.0."
      />

      <div style={{ display: "flex", gap: 12, flexWrap: "wrap", margin: "0 0 8px" }}>
        <Stat icon={<ListChecks size={16} />} value={totals.lines} label="Scope line items" />
        <Stat icon={<Clock size={16} />} value="1,150" label="Estimated hours" />
        <Stat icon={<DollarSign size={16} />} value="$200K" label="Net to firm" sub="$258,750 less $58,750 HIKE2 investment" />
        <Stat icon={<Users size={16} />} value="~425" label="Users provisioned" />
      </div>

      <div style={{ display: "flex", justifyContent: "flex-end", gap: 10, margin: "14px 0 22px" }}>
        <button className="ghostbtn" onClick={resetAll}
          style={ghostStyle}><RotateCcw size={14} /> Reset to original SOW</button>
      </div>

      {phases.map((p, i) => (
        <PhaseBlock key={p.id} phase={p} index={i} group={groupFor(p.id)}
          onUpdate={updateItem} onDelete={deleteItem} onAdd={addItem} />
      ))}

      <div style={{ marginTop: 28, padding: 20, background: "#FBF3E2",
        border: `1px solid ${C.lineDk}`, borderRadius: 12, display: "flex", gap: 12 }}>
        <AlertCircle size={20} color={C.hbOrange} style={{ flexShrink: 0, marginTop: 2 }} />
        <div style={{ fontSize: 13.5, color: C.muted, lineHeight: 1.55 }}>
          <strong style={{ color: C.ink }}>How to use this in our session.</strong> Walk each phase top to bottom.
          Use <em>Edit</em> to amend wording or assumptions, <em>Add line item</em> to capture new scope,
          and the comment field on any line to note open questions. Anything we change here becomes the basis
          for the revised SOW. Estimates remain time-and-materials at the blended $225/hr rate.
        </div>
      </div>
    </div>
  );
}

// ---- Phase block ----
function PhaseBlock({ phase, index, group, onUpdate, onDelete, onAdd }) {
  const [open, setOpen] = useState(true);
  const [adding, setAdding] = useState(false);
  const num = String(index + 1).padStart(2, "0");

  return (
    <section style={{ marginBottom: 22 }}>
      <div onClick={() => setOpen(!open)} style={{ display: "flex", alignItems: "center",
        gap: 14, cursor: "pointer", padding: "14px 18px", background: C.ink, color: "#fff",
        borderRadius: open ? "12px 12px 0 0" : 12, transition: "border-radius .2s" }}>
        <span style={{ fontFamily: "Georgia,serif", fontSize: 13, color: C.green, fontWeight: 700,
          letterSpacing: "0.05em" }}>{num}</span>
        <div style={{ flex: 1 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
            <h2 style={{ margin: 0, fontSize: 18, fontFamily: "Georgia,serif", fontWeight: 700 }}>
              {phase.name}
            </h2>
            {group && (
              <span style={{ fontSize: 10.5, background: "rgba(154,193,86,0.2)", color: C.green,
                padding: "2px 9px", borderRadius: 20, letterSpacing: "0.04em",
                textTransform: "uppercase", fontWeight: 600 }}>
                {group.label}
              </span>
            )}
            <span style={{ fontSize: 11, color: "rgba(255,255,255,0.5)" }}>
              {phase.items.length} item{phase.items.length !== 1 ? "s" : ""}
            </span>
          </div>
          <p style={{ margin: "3px 0 0", fontSize: 12.5, color: "rgba(255,255,255,0.6)", maxWidth: 760 }}>
            {phase.blurb}
          </p>
        </div>
        {open ? <ChevronDown size={20} /> : <ChevronRight size={20} />}
      </div>

      {open && (
        <div style={{ border: `1px solid ${C.line}`, borderTop: "none",
          borderRadius: "0 0 12px 12px", background: C.card, overflow: "hidden" }}>
          {phase.items.map((it, idx) => (
            <ScopeItem key={it.id} item={it} last={idx === phase.items.length - 1}
              onUpdate={(patch) => onUpdate(phase.id, it.id, patch)}
              onDelete={() => onDelete(phase.id, it.id)} />
          ))}
          {adding ? (
            <AddItemForm onCancel={() => setAdding(false)}
              onSave={(item) => { onAdd(phase.id, item); setAdding(false); }} />
          ) : (
            <button onClick={() => setAdding(true)} className="additem" style={{
              width: "100%", display: "flex", alignItems: "center", justifyContent: "center",
              gap: 8, padding: "13px", border: "none", borderTop: `1px dashed ${C.lineDk}`,
              background: "transparent", color: C.h2Orange, fontSize: 13.5, fontWeight: 600,
              cursor: "pointer" }}>
              <Plus size={16} /> Add line item to {phase.name}
            </button>
          )}
        </div>
      )}
    </section>
  );
}

// ---- Single editable scope item ----
function ScopeItem({ item, last, onUpdate, onDelete }) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(item);
  const [showComment, setShowComment] = useState(false);

  useEffect(() => setDraft(item), [item]);

  const save = () => { onUpdate(draft); setEditing(false); };
  const cancel = () => { setDraft(item); setEditing(false); };

  const flagged = item.flag;

  return (
    <div style={{ borderBottom: last ? "none" : `1px solid ${C.line}`,
      background: flagged ? "#FFFBF4" : "transparent", position: "relative" }}>
      {flagged && <div style={{ position: "absolute", left: 0, top: 0, bottom: 0, width: 3, background: C.hbOrange }} />}
      <div style={{ padding: "16px 20px 16px 22px" }}>
        {!editing ? (
          <>
            <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", gap: 16 }}>
              <div style={{ flex: 1 }}>
                <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
                  <h3 style={{ margin: 0, fontSize: 15.5, fontWeight: 700, color: C.ink }}>{item.name}</h3>
                  {item.sub && (
                    <span style={{ fontSize: 11.5, color: C.muted, background: C.paper,
                      border: `1px solid ${C.line}`, padding: "2px 9px", borderRadius: 6 }}>
                      {item.sub}
                    </span>
                  )}
                  {flagged && (
                    <span style={{ fontSize: 10.5, color: C.hbOrange, fontWeight: 700,
                      letterSpacing: "0.04em", textTransform: "uppercase",
                      display: "flex", alignItems: "center", gap: 4 }}>
                      <Star size={11} fill={C.hbOrange} /> Flagged
                    </span>
                  )}
                </div>
                <p style={{ margin: "8px 0 0", fontSize: 13.5, lineHeight: 1.6, color: "#3A352E", maxWidth: 820 }}>
                  {item.scope}
                </p>
                {item.assumptions && (
                  <p style={{ margin: "8px 0 0", fontSize: 12.5, lineHeight: 1.5, color: C.muted }}>
                    <span style={{ fontWeight: 700, color: C.greenDk }}>Assumption:</span> {item.assumptions}
                  </p>
                )}
                {item.comment && (
                  <div style={{ margin: "10px 0 0", padding: "8px 12px", background: "#FBF3E2",
                    borderRadius: 8, fontSize: 12.5, color: "#6B5320", display: "flex", gap: 7 }}>
                    <FileText size={14} style={{ flexShrink: 0, marginTop: 1 }} />
                    <span><strong>Firm note:</strong> {item.comment}</span>
                  </div>
                )}
              </div>
              <div style={{ display: "flex", gap: 4, flexShrink: 0 }}>
                <IconBtn title={flagged ? "Unflag" : "Flag for discussion"}
                  onClick={() => onUpdate({ flag: !flagged })}
                  active={flagged} accent={C.hbOrange}><Star size={15} /></IconBtn>
                <IconBtn title="Add / edit firm note" onClick={() => setShowComment(!showComment)}
                  active={showComment}><FileText size={15} /></IconBtn>
                <IconBtn title="Edit line item" onClick={() => setEditing(true)}><Pencil size={15} /></IconBtn>
                <IconBtn title="Remove line item" onClick={() => {
                  if (window.confirm(`Remove "${item.name}" from scope?`)) onDelete();
                }} accent="#C0392B"><Trash2 size={15} /></IconBtn>
              </div>
            </div>
            {showComment && (
              <div style={{ marginTop: 12, display: "flex", gap: 8 }}>
                <input autoFocus defaultValue={item.comment || ""} placeholder="Add a note or open question for this line…"
                  className="cinput" style={inputStyle}
                  onKeyDown={(e) => { if (e.key === "Enter") { onUpdate({ comment: e.target.value }); setShowComment(false); } }}
                  onBlur={(e) => { onUpdate({ comment: e.target.value }); setShowComment(false); }} />
              </div>
            )}
          </>
        ) : (
          <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
            <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
              <Field label="Line item" style={{ flex: "2 1 240px" }}>
                <input value={draft.name} onChange={(e) => setDraft({ ...draft, name: e.target.value })}
                  className="cinput" style={inputStyle} />
              </Field>
              <Field label="Tag / sub-label" style={{ flex: "1 1 180px" }}>
                <input value={draft.sub || ""} onChange={(e) => setDraft({ ...draft, sub: e.target.value })}
                  className="cinput" style={inputStyle} />
              </Field>
            </div>
            <Field label="Scope — client perspective (who / what / why)">
              <textarea value={draft.scope} onChange={(e) => setDraft({ ...draft, scope: e.target.value })}
                className="cinput" rows={4} style={{ ...inputStyle, resize: "vertical", lineHeight: 1.5 }} />
            </Field>
            <Field label="Assumptions">
              <textarea value={draft.assumptions || ""} onChange={(e) => setDraft({ ...draft, assumptions: e.target.value })}
                className="cinput" rows={2} style={{ ...inputStyle, resize: "vertical", lineHeight: 1.5 }} />
            </Field>
            <div style={{ display: "flex", gap: 8, justifyContent: "flex-end" }}>
              <button onClick={cancel} style={ghostStyle} className="ghostbtn"><X size={15} /> Cancel</button>
              <button onClick={save} style={primaryStyle} className="primarybtn"><Check size={15} /> Save changes</button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

function AddItemForm({ onSave, onCancel }) {
  const [d, setD] = useState({ name: "", sub: "", scope: "", assumptions: "" });
  const valid = d.name.trim() && d.scope.trim();
  return (
    <div style={{ padding: "18px 20px", background: "#FCFBF8", borderTop: `1px dashed ${C.lineDk}` }}>
      <div style={{ fontSize: 12, fontWeight: 700, color: C.h2Orange, textTransform: "uppercase",
        letterSpacing: "0.05em", marginBottom: 10 }}>New scope line item</div>
      <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
        <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
          <Field label="Line item" style={{ flex: "2 1 240px" }}>
            <input autoFocus value={d.name} onChange={(e) => setD({ ...d, name: e.target.value })}
              placeholder="e.g., Box integration" className="cinput" style={inputStyle} />
          </Field>
          <Field label="Tag / sub-label" style={{ flex: "1 1 180px" }}>
            <input value={d.sub} onChange={(e) => setD({ ...d, sub: e.target.value })}
              placeholder="e.g., OOTB install & config" className="cinput" style={inputStyle} />
          </Field>
        </div>
        <Field label="Scope — client perspective (who / what / why)">
          <textarea value={d.scope} onChange={(e) => setD({ ...d, scope: e.target.value })}
            rows={3} placeholder="Describe what's delivered and why it matters to the firm…"
            className="cinput" style={{ ...inputStyle, resize: "vertical", lineHeight: 1.5 }} />
        </Field>
        <Field label="Assumptions">
          <textarea value={d.assumptions} onChange={(e) => setD({ ...d, assumptions: e.target.value })}
            rows={2} placeholder="Key assumptions for the estimate…"
            className="cinput" style={{ ...inputStyle, resize: "vertical", lineHeight: 1.5 }} />
        </Field>
        <div style={{ display: "flex", gap: 8, justifyContent: "flex-end" }}>
          <button onClick={onCancel} style={ghostStyle} className="ghostbtn"><X size={15} /> Cancel</button>
          <button disabled={!valid} onClick={() => onSave({ ...d, id: "new-" + Date.now() })}
            style={{ ...primaryStyle, opacity: valid ? 1 : 0.45, cursor: valid ? "pointer" : "not-allowed" }}
            className="primarybtn"><Plus size={15} /> Add to scope</button>
        </div>
      </div>
    </div>
  );
}

// ---- shared bits ----
function IntroBand({ eyebrow, title, body }) {
  return (
    <div style={{ padding: "34px 0 26px" }}>
      <div style={{ fontSize: 11.5, fontWeight: 700, color: C.h2Orange, textTransform: "uppercase",
        letterSpacing: "0.1em", marginBottom: 10 }}>{eyebrow}</div>
      <h1 style={{ margin: 0, fontFamily: "Georgia,serif", fontSize: 30, fontWeight: 700,
        lineHeight: 1.15, letterSpacing: "-0.015em", maxWidth: 760 }}>{title}</h1>
      <p style={{ margin: "14px 0 0", fontSize: 15, lineHeight: 1.6, color: C.muted, maxWidth: 760 }}>{body}</p>
    </div>
  );
}

function Stat({ icon, value, label, sub }) {
  return (
    <div style={{ flex: "1 1 180px", background: C.card, border: `1px solid ${C.line}`,
      borderRadius: 12, padding: "16px 18px" }}>
      <div style={{ display: "flex", alignItems: "center", gap: 8, color: C.h2Orange, marginBottom: 8 }}>{icon}</div>
      <div style={{ fontFamily: "Georgia,serif", fontSize: 26, fontWeight: 700, lineHeight: 1, color: C.ink }}>{value}</div>
      <div style={{ fontSize: 12.5, color: C.muted, marginTop: 5 }}>{label}</div>
      {sub && <div style={{ fontSize: 11, color: C.faint, marginTop: 3 }}>{sub}</div>}
    </div>
  );
}

function Field({ label, children, style }) {
  return (
    <label style={{ display: "flex", flexDirection: "column", gap: 4, ...style }}>
      <span style={{ fontSize: 11, fontWeight: 700, color: C.muted, textTransform: "uppercase",
        letterSpacing: "0.04em" }}>{label}</span>
      {children}
    </label>
  );
}

function IconBtn({ children, onClick, title, active, accent }) {
  return (
    <button title={title} onClick={onClick} className="iconbtn" style={{
      width: 32, height: 32, display: "flex", alignItems: "center", justifyContent: "center",
      borderRadius: 8, border: `1px solid ${active ? (accent || C.ink) : C.line}`,
      background: active ? (accent || C.ink) : "#fff", color: active ? "#fff" : (accent || C.muted),
      cursor: "pointer", transition: "all .12s", flexShrink: 0 }}>
      {children}
    </button>
  );
}

const inputStyle = {
  width: "100%", padding: "9px 12px", borderRadius: 8, border: `1px solid ${C.lineDk}`,
  fontSize: 13.5, fontFamily: "inherit", color: C.ink, background: "#fff", outline: "none", boxSizing: "border-box",
};
const ghostStyle = {
  display: "flex", alignItems: "center", gap: 6, padding: "9px 16px", borderRadius: 8,
  border: `1px solid ${C.lineDk}`, background: "#fff", color: C.muted, fontSize: 13.5,
  fontWeight: 600, cursor: "pointer", fontFamily: "inherit",
};
const primaryStyle = {
  display: "flex", alignItems: "center", gap: 6, padding: "9px 18px", borderRadius: 8,
  border: "none", background: C.ink, color: "#fff", fontSize: 13.5, fontWeight: 600,
  cursor: "pointer", fontFamily: "inherit",
};

const globalCSS = `
  * { box-sizing: border-box; }
  .tabbtn:hover { color: ${C.ink} !important; }
  .iconbtn:hover { border-color: ${C.ink}; }
  .ghostbtn:hover { border-color: ${C.ink}; color: ${C.ink}; }
  .primarybtn:hover { background: #000; }
  .additem:hover { background: #FFF8F2 !important; }
  .cinput:focus { border-color: ${C.h2Orange}; box-shadow: 0 0 0 3px rgba(242,100,36,0.12); }
  @media (prefers-reduced-motion: reduce) { * { transition: none !important; } }
`;

// ============ TEAM VIEW ============
function TeamView() {
  const [assignments, setAssignments] = useState({});
  const [activeGroup, setActiveGroup] = useState("all");
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    (async () => {
      const raw = await store.get(TKEY);
      if (raw) { try { setAssignments(JSON.parse(raw)); } catch {} }
      setLoaded(true);
    })();
  }, []);

  const setName = async (roleId, name) => {
    const next = { ...assignments, [roleId]: name };
    setAssignments(next);
    await store.set(TKEY, JSON.stringify(next));
  };

  const allRoles = TEAM_GROUPS.flatMap((g) => g.items ? g.items : g.roles);
  const totalRoles = allRoles.length;
  const filledRoles = allRoles.filter((r) => (assignments[r.id] || "").trim()).length;

  const visibleGroups = activeGroup === "all"
    ? TEAM_GROUPS : TEAM_GROUPS.filter((g) => g.id === activeGroup);

  // side coverage tally
  const sides = { Attorney: 0, Administrative: 0 };
  allRoles.forEach((r) => {
    if (r.side === "Attorney") sides.Attorney++;
    if (r.side === "Administrative") sides.Administrative++;
    if (r.side === "Hybrid") { sides.Attorney += 0.5; sides.Administrative += 0.5; }
  });

  return (
    <div>
      <IntroBand
        eyebrow="Firm-Side Team · Who Should Be Involved"
        title="The people who make a firm-wide Slack rollout stick"
        body="Replacing the Hub and moving 450 people to a new way of communicating is a change-management effort first. Below is HIKE2's recommended firm-side team — built from the governance owners named in the SOW and the requirement to represent every department, with attorneys and administrative professionals at every layer. Assign real names as we work through it; your selections are saved automatically."
      />

      <div style={{ display: "flex", gap: 12, flexWrap: "wrap", marginBottom: 22 }}>
        <Stat icon={<Users size={16} />} value={`${filledRoles}/${totalRoles}`} label="Roles assigned" />
        <Stat icon={<Briefcase size={16} />} value={Math.round(sides.Attorney)} label="Attorney touchpoints" sub="Representation across practice groups" />
        <Stat icon={<Building2 size={16} />} value={Math.round(sides.Administrative)} label="Administrative touchpoints" sub="HR, Marketing, IT, Records, Office, Secretarial" />
        <Stat icon={<Star size={16} />} value={TEAM_GROUPS.length} label="Team layers" sub="Sponsor → Core → SME → Champions" />
      </div>

      {/* principles */}
      <div style={{ background: C.ink, color: "#fff", borderRadius: 14, padding: "22px 24px", marginBottom: 26 }}>
        <div style={{ fontSize: 11.5, fontWeight: 700, color: C.green, textTransform: "uppercase",
          letterSpacing: "0.08em", marginBottom: 14 }}>How we built this recommendation</div>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(280px,1fr))", gap: "12px 28px" }}>
          {TEAM_PRINCIPLES.map((p, i) => (
            <div key={i} style={{ display: "flex", gap: 10, fontSize: 13.5, lineHeight: 1.5,
              color: "rgba(255,255,255,0.85)" }}>
              <Check size={16} color={C.green} style={{ flexShrink: 0, marginTop: 2 }} />
              <span>{p}</span>
            </div>
          ))}
        </div>
      </div>

      {/* filter pills */}
      <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 18 }}>
        <Pill active={activeGroup === "all"} onClick={() => setActiveGroup("all")} dot={C.ink}>
          All layers
        </Pill>
        {TEAM_GROUPS.map((g) => (
          <Pill key={g.id} active={activeGroup === g.id} onClick={() => setActiveGroup(g.id)} dot={g.color}>
            {g.name}
          </Pill>
        ))}
      </div>

      {!loaded ? (
        <div style={{ padding: 40, textAlign: "center", color: C.muted }}>Loading…</div>
      ) : (
        visibleGroups.map((g) => (
          <TeamGroupBlock key={g.id} group={g} assignments={assignments} setName={setName} />
        ))
      )}

      <div style={{ marginTop: 24, padding: 20, background: "#EEF4E6",
        border: `1px solid ${C.green}`, borderRadius: 12, display: "flex", gap: 12 }}>
        <Users size={20} color={C.greenDk} style={{ flexShrink: 0, marginTop: 2 }} />
        <div style={{ fontSize: 13.5, color: "#3A4A28", lineHeight: 1.55 }}>
          <strong style={{ color: C.greenDk }}>Right-sizing for ~450 people.</strong> The core team stays small
          and empowered — typically 4–5 people who meet with HIKE2 weekly. SMEs join for discovery, mapping, and
          their own content build, then step back. The champion network is the part that scales: aim for roughly
          one champion per 20–30 staff, weighted toward the practice groups and departments that touch the
          intranet most. That balance keeps decisions fast while giving every corner of the firm a voice.
        </div>
      </div>
    </div>
  );
}

function TeamGroupBlock({ group, assignments, setName }) {
  return (
    <section style={{ marginBottom: 24 }}>
      <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 12 }}>
        <span style={{ width: 12, height: 12, borderRadius: 3, background: group.color, flexShrink: 0 }} />
        <h2 style={{ margin: 0, fontFamily: "Georgia,serif", fontSize: 20, fontWeight: 700 }}>{group.name}</h2>
      </div>
      <p style={{ margin: "0 0 14px 24px", fontSize: 13.5, color: C.muted, lineHeight: 1.55, maxWidth: 800 }}>
        {group.purpose}
      </p>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill,minmax(340px,1fr))", gap: 14 }}>
        {group.roles.map((r) => (
          <RoleCard key={r.id} role={r} accent={group.color}
            name={assignments[r.id] || ""} onName={(v) => setName(r.id, v)} />
        ))}
      </div>
    </section>
  );
}

function RoleCard({ role, accent, name, onName }) {
  const side = SIDE_STYLE[role.side] || SIDE_STYLE.Administrative;
  const [editing, setEditing] = useState(false);
  const [val, setVal] = useState(name);
  useEffect(() => setVal(name), [name]);

  return (
    <div style={{ background: C.card, border: `1px solid ${C.line}`, borderRadius: 12,
      overflow: "hidden", display: "flex", flexDirection: "column" }}>
      <div style={{ height: 4, background: accent }} />
      <div style={{ padding: "16px 18px", flex: 1, display: "flex", flexDirection: "column" }}>
        <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", gap: 8 }}>
          <h3 style={{ margin: 0, fontSize: 15.5, fontWeight: 700, lineHeight: 1.25 }}>{role.title}</h3>
          <span style={{ fontSize: 10, fontWeight: 700, padding: "3px 8px", borderRadius: 20,
            background: side.bg, color: side.fg, whiteSpace: "nowrap", letterSpacing: "0.02em" }}>
            {side.label}
          </span>
        </div>
        <div style={{ fontSize: 12.5, color: C.h2Orange, fontWeight: 600, marginTop: 4 }}>{role.who}</div>
        <div style={{ display: "flex", alignItems: "center", gap: 6, marginTop: 8, fontSize: 11.5,
          color: C.muted }}>
          <Clock size={12} /> {role.commitment}
        </div>
        <p style={{ margin: "10px 0 0", fontSize: 13, lineHeight: 1.55, color: "#3A352E", flex: 1 }}>
          {role.why}
        </p>
        <div style={{ marginTop: 12 }}>
          <div style={{ fontSize: 10.5, fontWeight: 700, color: C.faint, textTransform: "uppercase",
            letterSpacing: "0.05em", marginBottom: 6 }}>Responsibilities</div>
          <ul style={{ margin: 0, padding: 0, listStyle: "none", display: "flex",
            flexDirection: "column", gap: 5 }}>
            {role.responsibilities.map((x, i) => (
              <li key={i} style={{ display: "flex", gap: 7, fontSize: 12.5, color: C.muted, lineHeight: 1.4 }}>
                <span style={{ color: accent, fontWeight: 700, flexShrink: 0 }}>·</span> {x}
              </li>
            ))}
          </ul>
        </div>

        <div style={{ marginTop: 14, paddingTop: 14, borderTop: `1px solid ${C.line}` }}>
          {editing ? (
            <div style={{ display: "flex", gap: 6 }}>
              <input autoFocus value={val} onChange={(e) => setVal(e.target.value)}
                placeholder="Assign firm contact…" className="cinput"
                style={{ ...inputStyle, padding: "7px 10px", fontSize: 13 }}
                onKeyDown={(e) => { if (e.key === "Enter") { onName(val); setEditing(false); } }} />
              <button onClick={() => { onName(val); setEditing(false); }}
                style={{ ...primaryStyle, padding: "7px 11px" }} className="primarybtn"><Check size={14} /></button>
            </div>
          ) : (
            <button onClick={() => setEditing(true)} className="assignbtn" style={{
              width: "100%", display: "flex", alignItems: "center", justifyContent: "space-between",
              gap: 8, padding: "8px 12px", borderRadius: 8, cursor: "pointer", fontFamily: "inherit",
              border: name ? `1px solid ${accent}` : `1px dashed ${C.lineDk}`,
              background: name ? "#FCFBF8" : "#fff", fontSize: 13.5 }}>
              <span style={{ display: "flex", alignItems: "center", gap: 8,
                color: name ? C.ink : C.faint, fontWeight: name ? 700 : 500 }}>
                {name ? <Check size={14} color={accent} /> : <Plus size={14} />}
                {name || "Assign firm contact"}
              </span>
              <Pencil size={13} color={C.faint} />
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

function Pill({ active, onClick, dot, children }) {
  return (
    <button onClick={onClick} className="pill" style={{
      display: "flex", alignItems: "center", gap: 7, padding: "7px 14px", borderRadius: 20,
      border: `1px solid ${active ? C.ink : C.line}`, background: active ? C.ink : "#fff",
      color: active ? "#fff" : C.muted, fontSize: 13, fontWeight: 600, cursor: "pointer",
      fontFamily: "inherit", transition: "all .12s" }}>
      <span style={{ width: 8, height: 8, borderRadius: 2, background: dot, flexShrink: 0 }} />
      {children}
    </button>
  );
}

