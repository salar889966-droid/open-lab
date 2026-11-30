// Run against a dev server with a THROWAWAY database: BASE=http://localhost:8080 node scripts/e2e-marketplace.mjs
const BASE = process.env.BASE || "http://localhost:8080";
let fails = 0;
const check = (name, cond, extra = "") => { console.log(`${cond ? "PASS" : "FAIL"} ${name} ${cond ? "" : extra}`); if (!cond) fails++; };
class Client {
  cookie = "";
  async req(method, path, body) {
    const r = await fetch(BASE + path, { method, redirect: "manual", headers: { "Content-Type": "application/json", cookie: this.cookie }, body: body ? JSON.stringify(body) : undefined });
    const sc = r.headers.get("set-cookie"); if (sc) this.cookie = sc.split(";")[0];
    const text = await r.text(); let json; try { json = JSON.parse(text); } catch {}
    return { status: r.status, json, text };
  }
}
const id = Date.now(); const pw = "correct-horse-battery";
const mk = async (role, n) => { const c = new Client(); const r = await c.req("POST", "/api/auth/register", { name: `${role} ${n}`, email: `${role}${n}.${id}@example.com`, password: pw, role, skills: ["React"], headline: "Dev here", bio: "x".repeat(40) }); check(`register ${role}${n}`, r.status === 201, r.text); return c; };
const [c1, c2, f1, f2] = [await mk("CLIENT", 1), await mk("CLIENT", 2), await mk("FREELANCER", 1), await mk("FREELANCER", 2)];
const anon = new Client();

let r = await c1.req("POST", "/api/projects", { title: "Build a React dashboard", brief: "b".repeat(40), budgetMin: 500, budgetMax: 1500, category: "Web Development", skills: ["React", "TypeScript"] });
check("client creates project", r.status === 201, r.text); const pid = r.json.project.id;
r = await c1.req("POST", "/api/projects", { title: "Design a logo please", brief: "b".repeat(40), budgetMin: 50, budgetMax: 100, category: "Design & Creative", skills: ["Figma"] });
const pid2 = r.json.project.id;

// public listing + filters
const list = async q => (await anon.req("GET", "/projects?" + q)).text;
check("public listing shows project", (await list("")).includes("Build a React dashboard"));
check("filter category", !(await list("category=Design%20%26%20Creative")).includes("Build a React dashboard"));
check("filter skills", (await list("skills=React")).includes("Build a React dashboard") && !(await list("skills=React")).includes("Design a logo"));
check("filter budget", !(await list("min=1000")).includes("Design a logo") && (await list("min=1000")).includes("Build a React dashboard"));
check("search", (await list("q=logo")).includes("Design a logo") && !(await list("q=logo")).includes("React dashboard"));
check("public detail", (await anon.req("GET", `/projects/${pid}`)).status === 200);

// auth / role
const prop = { projectId: pid, coverLetter: "I will build this with care and speed.", price: 900, deliveryDays: 14 };
check("anon cannot propose", (await anon.req("POST", "/api/proposals", prop)).status === 401);
check("client cannot propose", (await c1.req("POST", "/api/proposals", prop)).status === 403);
check("validation", (await f1.req("POST", "/api/proposals", { ...prop, price: -1 })).status === 400);
r = await f1.req("POST", "/api/proposals", prop); check("freelancer proposes", r.status === 201, r.text); const prId = r.json.proposal.id;
check("duplicate blocked", (await f1.req("POST", "/api/proposals", prop)).status === 409);
r = await f2.req("POST", "/api/proposals", { ...prop, price: 700 }); const pr2 = r.json.proposal.id;
r = await f1.req("GET", "/api/proposals"); check("freelancer sees own only", r.json.proposals.length === 1 && r.json.proposals[0].status === "PENDING");
check("client cannot list freelancer proposals", (await c1.req("GET", "/api/proposals")).status === 403);

// ownership + client-only actions
check("freelancer cannot accept", (await f1.req("PATCH", `/api/proposals/${prId}`, { action: "accept" })).status === 403);
check("other client cannot accept", (await c2.req("PATCH", `/api/proposals/${prId}`, { action: "accept" })).status === 404);
check("other client cannot see manage page", (await c2.req("GET", `/dashboard/projects/${pid}`)).status === 404);
check("owner sees manage page + proposals", (await c1.req("GET", `/dashboard/projects/${pid}`)).text.replace(/<!-- -->/g,"").includes("Proposals (2)"));
check("other freelancer cannot withdraw", (await f2.req("PATCH", `/api/proposals/${prId}`, { action: "withdraw" })).status === 404);
check("freelancer cannot change project status", (await f1.req("PATCH", `/api/projects/${pid}`, { status: "CLOSED" })).status === 403);
check("other client cannot change status", (await c2.req("PATCH", `/api/projects/${pid}`, { status: "CLOSED" })).status === 404);
check("client can view proposer profile", (await c1.req("GET", `/freelancers/${(await f1.req("GET","/api/auth/me")).json?.user?.id ?? ""}`)).status !== 500);
const fid = (await f1.req("GET", "/api/auth/me")).json?.user?.id;
check("client views linked profile", (await c1.req("GET", `/freelancers/${fid}`)).status === 200);
check("unlinked client blocked from profile", (await c2.req("GET", `/freelancers/${fid}`)).status === 404);

// accept flow
check("reject own pending", (await c1.req("PATCH", `/api/proposals/${pr2}`, { action: "reject" })).json?.status === "REJECTED");
check("accept", (await c1.req("PATCH", `/api/proposals/${prId}`, { action: "accept" })).json?.status === "ACCEPTED");
check("project now HIRED", (await c1.req("GET", `/dashboard/projects/${pid}`)).text.includes("HIRED"));
check("re-accept blocked", (await c1.req("PATCH", `/api/proposals/${prId}`, { action: "accept" })).status === 409);
check("hired project leaves public list", !(await list("")).includes("Build a React dashboard"));
check("no new proposals when hired", (await f2.req("POST", "/api/proposals", prop)).status === 404);
check("status locked when hired", (await c1.req("PATCH", `/api/projects/${pid}`, { status: "OPEN" })).status === 409);
// status management
check("close", (await c1.req("PATCH", `/api/projects/${pid2}`, { status: "CLOSED" })).status === 200);
check("closed not public", (await anon.req("GET", `/projects/${pid2}`)).status === 404);
// existing flows
check("login still works", (await new Client().req("POST", "/api/auth/login", { email: `CLIENT1.${id}@example.com`.toLowerCase(), password: pw })).status === 200);
check("profile update works", (await f1.req("PATCH", "/api/profile", { displayName: "Fre One", headline: "Senior dev", bio: "y".repeat(40), skills: ["React"], hourlyRate: 40, currency: "USD" })).status === 200);
check("client blocked from profile update", (await c1.req("PATCH", "/api/profile", {})).status === 403);
console.log(fails ? `${fails} FAILED` : "ALL PASSED"); process.exit(fails ? 1 : 0);
