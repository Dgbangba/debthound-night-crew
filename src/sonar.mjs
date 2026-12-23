/**
 * SonarQube Cloud reads for Scout/Reporter. Optional: without SONAR_TOKEN and
 * SONAR_PROJECT_KEY every call returns { configured: false } and the crew
 * reports the skip honestly instead of pretending.
 */
export function sonarConfig(env = process.env) {
  return {
    token: env.SONAR_TOKEN || "",
    projectKey: env.SONAR_PROJECT_KEY || "",
    org: env.SONAR_ORG || "",
    host: (env.SONAR_HOST || "https://sonarcloud.io").replace(/\/$/, ""),
  };
}

async function sonarGet(config, path, params) {
  const url = new URL(`${config.host}${path}`);
  for (const [key, value] of Object.entries(params)) {
    if (value) url.searchParams.set(key, value);
  }
  const auth = Buffer.from(`${config.token}:`).toString("base64");
  const response = await fetch(url, { headers: { Authorization: `Basic ${auth}` } });
  if (!response.ok) throw new Error(`SonarQube ${path} -> HTTP ${response.status}`);
  return response.json();
}

export async function fetchSonarIssues(config) {
  if (!config.token || !config.projectKey) return { configured: false, issues: [] };
  const data = await sonarGet(config, "/api/issues/search", {
    componentKeys: config.projectKey,
    organization: config.org,
    resolved: "false",
    ps: "50",
  });
  const issues = (data.issues || []).map((issue) => ({
    id: `sonar-${issue.key}`,
    file: (issue.component || "").split(":").pop(),
    line: issue.line || 1,
    rule: issue.rule || "sonar",
    safe: false,
    message: issue.message || "SonarQube issue",
    text: "",
    source: "sonarqube",
    severity: issue.severity || "",
  }));
  return { configured: true, issues, total: data.total ?? issues.length };
}

export async function fetchQualityGate(config) {
  if (!config.token || !config.projectKey) return { configured: false, status: "not-configured" };
  const data = await sonarGet(config, "/api/qualitygates/project_status", {
    projectKey: config.projectKey,
    organization: config.org,
  });
  return { configured: true, status: data.projectStatus?.status || "unknown" };
}
